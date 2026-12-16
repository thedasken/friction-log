import pg from "pg"

import { withExplicitSsl } from "@/lib/db/connection-string"

const globalForPool = globalThis as unknown as { frictionLogPool?: pg.Pool }

/** Lazily created pool on the pooled connection; reused across dev reloads. */
export function pool(): pg.Pool {
  globalForPool.frictionLogPool ??= new pg.Pool({
    connectionString: withExplicitSsl(process.env.DATABASE_URL!),
  })
  return globalForPool.frictionLogPool
}
