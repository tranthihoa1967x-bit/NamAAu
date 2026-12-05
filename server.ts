import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type { DbAdapter } from './shared/db-adapter.ts';
import {
  AppError,
  bootstrapAdmin,
  createOrder,
  getAdminStatus,
  listAdminOrders,
  listProducts,
  listSecurityAuditLogs,
  loginAdmin,
  logoutAdmin,
  lookupOrder,
  updateOrderStatus,
  updateVariantInventory,
  verifyAdminToken,
  type SecurityEnv,
} from './shared/store-service.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback when SESSION_SECRET is unset (never hardcoded)
const SESSION_SECRET = process.env.SESSION_SECRET || randomBytes(32).toString('hex');

const securityEnv: SecurityEnv = {
  adminPasscode: process.env.ADMIN_PASSCODE,
  sessionSecret: SESSION_SECRET,
};

function createLocalSqliteAdapter(): DbAdapter {
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'nha-nam.sqlite');
  const sqlite = new DatabaseSync(dbPath);

  const schemaSql = fs.readFileSync(
    path.resolve(process.cwd(), 'db', 'schema.sql'),
    'utf-8'
  );
  const seedSql = fs.readFileSync(
    path.resolve(process.cwd(), 'db', 'seed.sql'),
    'utf-8'
  );

  // Safely upgrade existing local SQLite catalog from legacy multi-mushroom categories to Nấm Mối Đen categories
  const tableInfo = sqlite
    .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='products'")
    .get() as { sql?: string } | undefined;
  if (tableInfo?.sql && !tableInfo.sql.includes("'fresh'")) {
    sqlite.exec('PRAGMA foreign_keys = OFF; DROP TABLE IF EXISTS product_variants; DROP TABLE IF EXISTS products; PRAGMA foreign_keys = ON;');
  }

  sqlite.exec(schemaSql);
  sqlite.exec(seedSql);

  return {
    runtime: 'local-sqlite',
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = sqlite.prepare(sql);
      return stmt.all(...(params as SQLInputValue[])) as T[];
    },
    async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = sqlite.prepare(sql);
      const row = stmt.get(...(params as SQLInputValue[]));
      return (row as T | undefined) ?? null;
    },
    async run(sql: string, params: unknown[] = []) {
      const stmt = sqlite.prepare(sql);
      const result = stmt.run(...(params as SQLInputValue[]));
      return { changes: Number(result.changes ?? 0) };
    },
  };
}

// In-memory sliding-window rate limiter for auth & write endpoints
const rateBuckets = new Map<string, number[]>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({
        error: 'Quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
      });
      return;
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

async function startServer() {
  const db = createLocalSqliteAdapter();
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Strict security headers without breaking AI Studio preview iframe
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    next();
  });

  // Same-origin / allowed-host check for mutating API routes
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (origin && host) {
      try {
        const parsedOrigin = new URL(origin);
        const expectedHost = Array.isArray(host) ? host[0] : host;
        if (parsedOrigin.host !== expectedHost) {
          res.status(403).json({ error: 'Origin không hợp lệ' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Origin không hợp lệ' });
        return;
      }
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
    const token = extractBearer(req);
    const valid = await verifyAdminToken(db, securityEnv, token);
    if (!valid) {
      res.status(401).json({ error: 'Phiên quản trị không hợp lệ hoặc đã hết hạn' });
      return;
    }
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, runtime: db.runtime });
  });

  app.get('/api/products', async (req, res, next) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const search = typeof req.query.q === 'string' ? req.query.q : undefined;
      const products = await listProducts(db, category, search);
      res.json({ products });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders', rateLimit(15, 60_000), async (req, res, next) => {
    try {
      const order = await createOrder(db, req.body);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders/lookup', rateLimit(20, 60_000), async (req, res, next) => {
    try {
      const order = await lookupOrder(db, req.body);
      res.json({ order });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/status', async (req, res, next) => {
    try {
      const status = await getAdminStatus(db, securityEnv, extractBearer(req));
      res.json(status);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/bootstrap', rateLimit(5, 300_000), async (req, res, next) => {
    try {
      const result = await bootstrapAdmin(db, securityEnv, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/login', rateLimit(8, 300_000), async (req, res, next) => {
    try {
      const result = await loginAdmin(db, securityEnv, req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/logout', async (req, res, next) => {
    try {
      await logoutAdmin(db, securityEnv, extractBearer(req));
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/orders', requireAdmin, async (_req, res, next) => {
    try {
      const orders = await listAdminOrders(db);
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/admin/orders/:code', requireAdmin, async (req, res, next) => {
    try {
      const updated = await updateOrderStatus(db, String(req.params.code), req.body);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/admin/variants/:sku', requireAdmin, async (req, res, next) => {
    try {
      const variant = await updateVariantInventory(db, String(req.params.sku), req.body);
      res.json({ variant });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/audit-logs', requireAdmin, async (_req, res, next) => {
    try {
      const logs = await listSecurityAuditLogs(db);
      res.json({ logs });
    } catch (err) {
      next(err);
    }
  });

  // Structured JSON error handler without leaking stack traces
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại.' });
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NhaNamAAu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
