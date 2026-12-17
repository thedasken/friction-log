import { defineConfig, devices } from "@playwright/test"

import { E2E_OWNER_EMAIL } from "./e2e/session"

const PORT = 3100

// Run through `pnpm e2e`, which points DATABASE_URL at an ephemeral Neon
// branch. The server below inherits it, along with NEON_AUTH_* from `.env.local`.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  // Server Actions round-trip to a remote Neon branch: the default 30 s test
  // and 5 s expect timeouts flake when the link is slow.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: `http://localhost:${PORT}/auth/sign-in`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { ALLOWED_EMAIL: E2E_OWNER_EMAIL },
  },
})
