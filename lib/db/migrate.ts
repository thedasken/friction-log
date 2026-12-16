import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

import pg from "pg"

import { withExplicitSsl } from "./connection-string.ts"

const MIGRATION_FILE = /^\d{4}_[a-z0-9_]+\.sql$/

/**
 * Applies pending SQL migrations from `dir`, in file-name order, each in its
 * own transaction. Must be given the unpooled (direct) connection string.
 * Returns the names of the migrations applied by this run.
 */
export async function migrate(
  connectionString: string,
  dir: string
): Promise<string[]> {
  const files = (await readdir(dir))
    .filter((f) => MIGRATION_FILE.test(f))
    .sort()
  const client = new pg.Client({
    connectionString: withExplicitSsl(connectionString),
  })
  await client.connect()
  try {
    // Serialise concurrent runs (e.g. two deploys) on the same database.
    await client.query("select pg_advisory_lock(hashtext('schema_migrations'))")
    await client.query(`
      create table if not exists schema_migrations (
        version text primary key,
        applied_at timestamptz not null default now()
      )
    `)
    const { rows } = await client.query<{ version: string }>(
      "select version from schema_migrations"
    )
    const applied = new Set(rows.map((r) => r.version))
    const done: string[] = []
    for (const file of files) {
      if (applied.has(file)) continue
      const sql = await readFile(path.join(dir, file), "utf8")
      await client.query("begin")
      try {
        await client.query(sql)
        await client.query(
          "insert into schema_migrations (version) values ($1)",
          [file]
        )
        await client.query("commit")
      } catch (error) {
        await client.query("rollback")
        throw new Error(`Migration ${file} failed`, { cause: error })
      }
      done.push(file)
    }
    return done
  } finally {
    await client.end()
  }
}
