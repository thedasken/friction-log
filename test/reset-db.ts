import pg from "pg"

import { withExplicitSsl } from "../lib/db/connection-string.ts"

/**
 * Empties the tables Seam 1 tests write to. Safe: `test/setup.ts` points
 * `DATABASE_URL` at the run's ephemeral Neon branch, never at a real database.
 * Add each new table here.
 */
export async function resetDatabase(): Promise<void> {
  const client = new pg.Client({
    connectionString: withExplicitSsl(process.env.DATABASE_URL!),
  })
  await client.connect()
  try {
    await client.query("delete from friction")
    await client.query("delete from project")
  } finally {
    await client.end()
  }
}
