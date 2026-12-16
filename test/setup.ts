import { inject } from "vitest"

// Point every test at the run's ephemeral Neon branch, never at the linked one.
process.env.DATABASE_URL = inject("databaseUrl")
process.env.DATABASE_URL_UNPOOLED = inject("databaseUrlUnpooled")
