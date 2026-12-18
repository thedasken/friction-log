import pg from "pg"

import { withExplicitSsl } from "../lib/db/connection-string.ts"

/**
 * Restores writable tables to their initial state for Seam 1 tests.
 * Safe: `test/setup.ts` points `DATABASE_URL` at the run's ephemeral Neon branch.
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
    await client.query(
      "update settings set export_prompt = null where singleton"
    )
  } finally {
    await client.end()
  }
}
