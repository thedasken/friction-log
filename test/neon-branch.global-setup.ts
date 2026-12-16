import type { TestProject } from "vitest/node"

import { createEphemeralBranch } from "./neon-branch.ts"

/** Seam 1 harness: one ephemeral Neon branch per Vitest run. */
export default async function setup(project: TestProject) {
  const branch = await createEphemeralBranch("test")
  project.provide("databaseUrl", branch.databaseUrl)
  project.provide("databaseUrlUnpooled", branch.databaseUrlUnpooled)
  return branch.destroy
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string
    databaseUrlUnpooled: string
  }
}
