import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

import requireOwnerGuard from "./eslint-rules/require-owner-guard.mjs"

const frictionLog = { rules: { "require-owner-guard": requireOwnerGuard } }

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Owner allowlist on every server entry point (proxy.ts only checks that a
  // session exists). See lib/auth/owner.ts.
  {
    files: ["app/**/*.{ts,tsx}"],
    plugins: { "friction-log": frictionLog },
    rules: {
      "friction-log/require-owner-guard": [
        "error",
        { guard: "requireOwner", scope: "use-server", exempt: ["signOut"] },
      ],
    },
  },
  {
    files: ["app/**/route.ts"],
    // Auth plumbing: the Neon Auth proxy and the refusal/sign-out route.
    ignores: ["app/api/auth/**", "app/auth/refuse/**"],
    plugins: { "friction-log": frictionLog },
    rules: {
      "friction-log/require-owner-guard": [
        "error",
        { guard: "ownerOrErrorResponse", scope: "exports" },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
])

export default eslintConfig
