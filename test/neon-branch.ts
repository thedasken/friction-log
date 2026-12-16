import { execFile } from "node:child_process"
import path from "node:path"
import { promisify } from "node:util"

import { migrate } from "../lib/db/migrate.ts"

const run = promisify(execFile)

async function neon(args: string[]): Promise<string> {
  const { stdout } = await run("neon", args, { env: process.env })
  return stdout.trim()
}

export type EphemeralBranch = {
  databaseUrl: string
  databaseUrlUnpooled: string
  /** Deletes the branch. */
  destroy: () => Promise<void>
}

/**
 * One ephemeral Neon branch, created from the default branch and migrated.
 * It also expires after an hour in case `destroy` never runs. Shared by the
 * Seam 1 (Vitest) and Seam 2 (Playwright) harnesses.
 */
export async function createEphemeralBranch(
  prefix: string
): Promise<EphemeralBranch> {
  const name = `${prefix}-${new Date().toISOString().replace(/[:.]/g, "-")}`
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
  const created = JSON.parse(
    await neon([
      "branches",
      "create",
      "--name",
      name,
      "--expires-at",
      expiresAt,
      "--no-secrets",
      "--output",
      "json",
    ])
  )
  const branchId: string = created.branch?.id ?? created.id
  if (!branchId)
    throw new Error(`Unexpected neon output: ${JSON.stringify(created)}`)

  try {
    const [databaseUrlUnpooled, databaseUrl] = await Promise.all([
      neon(["connection-string", branchId]),
      neon(["connection-string", branchId, "--pooled"]),
    ])

    await migrate(
      databaseUrlUnpooled,
      path.resolve(import.meta.dirname, "../migrations")
    )

    return {
      databaseUrl,
      databaseUrlUnpooled,
      destroy: async () => {
        await neon(["branches", "delete", branchId])
      },
    }
  } catch (error) {
    await neon(["branches", "delete", branchId]).catch(() => {})
    throw error
  }
}
