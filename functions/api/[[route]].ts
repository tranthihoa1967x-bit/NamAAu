import { randomBytes } from 'node:crypto';
import { createD1Adapter, type CloudflareD1Database } from '../../shared/db-adapter.ts';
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
} from '../../shared/store-service.ts';

interface PagesEnv {
  DB: CloudflareD1Database;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

let ephemeralEdgeSecret: string | null = null;

function getSecurityEnv(env: PagesEnv): SecurityEnv {
  if (!env.SESSION_SECRET && !ephemeralEdgeSecret) {
    ephemeralEdgeSecret = randomBytes(32).toString('hex');
  }
  return {
    adminPasscode: env.ADMIN_PASSCODE,
    sessionSecret: env.SESSION_SECRET || ephemeralEdgeSecret!,
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

function extractBearer(request: Request): string | undefined {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '');
  const method = request.method.toUpperCase();

  // Enforce same-origin on mutating requests
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) {
    return json({ error: 'Origin không hợp lệ' }, 403);
  }

  const db = createD1Adapter(env.DB);
  const secEnv = getSecurityEnv(env);
  const bearer = extractBearer(request);

  try {
    if (method === 'GET' && path === '/health') {
      return json({ ok: true, runtime: 'cloudflare-d1' });
    }

    if (method === 'GET' && path === '/products') {
      const category = url.searchParams.get('category') ?? undefined;
      const q = url.searchParams.get('q') ?? undefined;
      const products = await listProducts(db, category, q);
      return json({ products });
    }

    if (method === 'POST' && path === '/orders') {
      const body = await request.json();
      const order = await createOrder(db, body);
      return json({ order }, 201);
    }

    if (method === 'POST' && path === '/orders/lookup') {
      const body = await request.json();
      const order = await lookupOrder(db, body);
      return json({ order });
    }

    if (method === 'GET' && path === '/admin/status') {
      const status = await getAdminStatus(db, secEnv, bearer);
      return json(status);
    }

    if (method === 'POST' && path === '/admin/bootstrap') {
      const body = await request.json();
      const result = await bootstrapAdmin(db, secEnv, body);
      return json(result, 201);
    }

    if (method === 'POST' && path === '/admin/login') {
      const body = await request.json();
      const result = await loginAdmin(db, secEnv, body);
      return json(result);
    }

    if (method === 'POST' && path === '/admin/logout') {
      await logoutAdmin(db, secEnv, bearer);
      return json({ ok: true });
    }

    // Protected admin endpoints
    if (path.startsWith('/admin/')) {
      const isValid = await verifyAdminToken(db, secEnv, bearer);
      if (!isValid) {
        return json({ error: 'Phiên quản trị không hợp lệ hoặc đã hết hạn' }, 401);
      }

      if (method === 'GET' && path === '/admin/orders') {
        const orders = await listAdminOrders(db);
        return json({ orders });
      }

      if (method === 'PATCH' && path.startsWith('/admin/orders/')) {
        const code = decodeURIComponent(path.slice('/admin/orders/'.length));
        const body = await request.json();
        const updated = await updateOrderStatus(db, code, body);
        return json(updated);
      }

      if (method === 'PATCH' && path.startsWith('/admin/variants/')) {
        const sku = decodeURIComponent(path.slice('/admin/variants/'.length));
        const body = await request.json();
        const variant = await updateVariantInventory(db, sku, body);
        return json({ variant });
      }

      if (method === 'GET' && path === '/admin/audit-logs') {
        const logs = await listSecurityAuditLogs(db);
        return json({ logs });
      }
    }

    return json({ error: 'Không tìm thấy endpoint' }, 404);
  } catch (err) {
    if (err instanceof AppError) {
      return json({ error: err.message }, err.status);
    }
    return json({ error: 'Lỗi hệ thống máy chủ Edge' }, 500);
  }
}
