import pg from "pg"

const globalForPool = globalThis as unknown as { frictionLogPool?: pg.Pool }

/** Lazily created pool on the pooled connection; reused across dev reloads. */
export function pool(): pg.Pool {
  globalForPool.frictionLogPool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
  })
  return globalForPool.frictionLogPool
}
