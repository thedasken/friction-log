import path from "node:path"

import { migrate } from "../lib/db/migrate.ts"

const url = process.env.DATABASE_URL_UNPOOLED
if (!url) {
  console.error("DATABASE_URL_UNPOOLED is not set")
  process.exit(1)
}

const applied = await migrate(
  url,
  path.resolve(import.meta.dirname, "../migrations")
)
console.log(
  applied.length ? `Applied: ${applied.join(", ")}` : "No pending migrations"
)
