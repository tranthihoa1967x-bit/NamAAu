export interface SqlRunResult {
  changes: number;
}

export interface DbAdapter {
  readonly runtime: 'cloudflare-d1' | 'local-sqlite';
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<SqlRunResult>;
  execScript?(sql: string): Promise<void>;
}

/**
 * Wraps Cloudflare D1Database using strictly parameterized bind() calls.
 */
export interface CloudflareD1PreparedStatement {
  bind(...values: unknown[]): CloudflareD1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

export interface CloudflareD1Database {
  prepare(query: string): CloudflareD1PreparedStatement;
}

export function createD1Adapter(d1: CloudflareD1Database): DbAdapter {
  return {
    runtime: 'cloudflare-d1',
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = d1.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      const result = await bound.all<T>();
      return result.results ?? [];
    },
    async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = d1.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      return await bound.first<T>();
    },
    async run(sql: string, params: unknown[] = []): Promise<SqlRunResult> {
      const stmt = d1.prepare(sql);
      const bound = params.length > 0 ? stmt.bind(...params) : stmt;
      const result = await bound.run();
      return { changes: result.meta?.changes ?? 0 };
    },
  };
}
