import { existsSync } from "node:fs"

import tsconfigPaths from "vite-tsconfig-paths"
import { defineConfig } from "vitest/config"

// Neon credentials for the CLI (NEON_API_KEY, NEON_PROJECT_ID) may live here.
// DATABASE_URL* are overridden per run by test/setup.ts.
if (existsSync(".env.local")) process.loadEnvFile(".env.local")

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    globalSetup: ["test/neon-branch.global-setup.ts"],
    setupFiles: ["test/setup.ts"],
    hookTimeout: 120_000,
    // Every test round-trips to a remote Neon branch: the 5 s default flakes
    // when the link is slow.
    testTimeout: 30_000,
    // All files share one ephemeral database and reset it in beforeEach.
    fileParallelism: false,
  },
})
