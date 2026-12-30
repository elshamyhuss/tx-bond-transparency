import { readFileSync } from "node:fs";
import path from "node:path";
import { seed } from "../db/seed";

// One query interface over two engines:
//  - production / DCS: a managed PostgreSQL reached through DATABASE_URL (node-postgres pool);
//  - demo and tests: PGlite, real PostgreSQL compiled to WebAssembly, in memory, seeded with fictional data.
export type Db = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  /** Run statements atomically on one connection. */
  transaction<T>(fn: (d: Db) => Promise<T>): Promise<T>;
};

type GlobalWithDb = typeof globalThis & { __bondDb?: Promise<Db> };
const g = globalThis as GlobalWithDb;

export function db(): Promise<Db> {
  if (!g.__bondDb) g.__bondDb = open();
  return g.__bondDb;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 10 });
    const wrap = (c: { query: (sql: string, p?: unknown[]) => Promise<{ rows: unknown[] }> }): Omit<Db, "transaction"> => ({
      async query<T>(sql: string, params?: unknown[]) { return (await c.query(sql, params)).rows as T[]; },
      async exec(sql: string) { await c.query(sql); },
    });
    return {
      ...wrap(pool),
      async transaction(fn) {
        const client = await pool.connect();
        const d: Db = { ...wrap(client), transaction: (f) => f(d) };
        try {
          await client.query("begin");
          const out = await fn(d);
          await client.query("commit");
          return out;
        } catch (e) {
          await client.query("rollback");
          throw e;
        } finally {
          client.release();
        }
      },
    } as Db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite();
  const d: Db = {
    async query<T>(sql: string, params?: unknown[]) { return (await pg.query<T>(sql, params as unknown[])).rows; },
    async exec(sql) { await pg.exec(sql); },
    transaction: (fn) => pg.transaction(async (t) => {
      const inner: Db = {
        async query<T>(sql: string, params?: unknown[]) { return (await t.query<T>(sql, params as unknown[])).rows; },
        async exec(sql) { await t.exec(sql); },
        transaction: (f) => f(inner),
      };
      return fn(inner);
    }),
  };
  await d.exec(readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  await seed(d);
  return d;
}

export async function audit(d: Db, a: { actorId?: number | null; channel: string; entity: string; entityId: string; action: string; before?: unknown; after?: unknown }) {
  await d.query(
    "insert into audit_log (actor_id, channel, entity, entity_id, action, before, after) values ($1,$2,$3,$4,$5,$6,$7)",
    [a.actorId ?? null, a.channel, a.entity, a.entityId, a.action, a.before ? JSON.stringify(a.before) : null, a.after ? JSON.stringify(a.after) : null],
  );
}
