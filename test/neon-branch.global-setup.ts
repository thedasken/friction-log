import { execFile } from "node:child_process"
import path from "node:path"
import { promisify } from "node:util"

import type { TestProject } from "vitest/node"

import { migrate } from "../lib/db/migrate.ts"

const run = promisify(execFile)

async function neon(args: string[]): Promise<string> {
  const { stdout } = await run("neon", args, { env: process.env })
  return stdout.trim()
}

/**
 * Seam 1 harness: one ephemeral Neon branch per test run, created from the
 * default branch, migrated, then deleted. The branch also expires after an
 * hour in case teardown never runs.
 */
export default async function setup(project: TestProject) {
  const name = `test-${new Date().toISOString().replace(/[:.]/g, "-")}`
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

    project.provide("databaseUrl", databaseUrl)
    project.provide("databaseUrlUnpooled", databaseUrlUnpooled)
  } catch (error) {
    await neon(["branches", "delete", branchId]).catch(() => {})
    throw error
  }

  return async () => {
    await neon(["branches", "delete", branchId])
  }
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string
    databaseUrlUnpooled: string
  }
}
