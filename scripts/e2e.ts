import { spawn } from "node:child_process"
import { existsSync } from "node:fs"

import { createEphemeralBranch } from "../test/neon-branch.ts"

/**
 * Seam 2 entry point (`pnpm e2e`): creates an ephemeral Neon branch, runs
 * Playwright against an app server wired to it, then deletes the branch.
 */
if (existsSync(".env.local")) process.loadEnvFile(".env.local")

// Ctrl-C also reaches Playwright; stay alive until it exits so the branch
// is deleted below instead of lingering until it expires.
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {})

const branch = await createEphemeralBranch("e2e")
let code = 1
try {
  code = await new Promise<number>((resolve, reject) => {
    const child = spawn(
      "pnpm",
      ["exec", "playwright", "test", ...process.argv.slice(2)],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          DATABASE_URL: branch.databaseUrl,
          DATABASE_URL_UNPOOLED: branch.databaseUrlUnpooled,
        },
      }
    )
    child.on("error", reject)
    child.on("close", (status) => resolve(status ?? 1))
  })
} finally {
  await branch.destroy()
}
process.exit(code)
