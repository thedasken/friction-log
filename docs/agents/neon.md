# Neon notes

Facts about this project's Neon setup that the docs, config and `--help` don't
make obvious. Check `neon <command> --help` for anything else.

## Neon Auth (Managed Better Auth)

- **Session lifetime is not configurable**: no Console, CLI, API or SDK
  setting (checked 2026-12-16). `cookies.sessionDataTtl` in `createNeonAuth`
  only sets the cache TTL of the signed `session_data` cookie. Measured on
  `production` (2026-12-16): sessions expire 7 days after creation. Real expiry:
  `select "createdAt", "expiresAt" from neon_auth.session`.
- **New branches start with email/password on and a shared Google provider.**
  This app wants GitHub only: `scripts/setup-auth.sh` fixes a branch.
- **GitHub OAuth callback URL**: `${NEON_AUTH_BASE_URL}/callback/github`. It
  lives on the Neon Auth host, so one GitHub OAuth App serves local and prod.
- **Reading config**: `neon neon-auth status`, `neon neon-auth oauth-provider
list`, `neon neon-auth config email-password get`. There is no
  `neon neon-auth config get`.
- **Schema**: users and sessions are in `neon_auth."user"` / `neon_auth.session`
  with camelCase columns (`"emailVerified"`, `"expiresAt"`, `"userId"`).
- **A forged `session_data` cookie signs in without the auth service.**
  `auth.getSession()` accepts `__Secure-neon-auth.local.session_data` (JWT,
  HS256, signed with `NEON_AUTH_COOKIE_SECRET`) when
  `__Secure-neon-auth.session_token` is also present, and never calls Neon
  Auth. The E2E harness relies on it (`e2e/session.ts`). Recheck on every
  `@neon/auth` upgrade.
- **Server-side sign-out** writes cookies, so call `auth.signOut()` from a
  Server Action or Route Handler, never from a Server Component render.

## CLI

- `neon connection-string <branch>` prints a bare string even with
  `--output json`; it is unpooled unless `--pooled`.
- The project id comes from `.neon` (gitignored) or `NEON_PROJECT_ID`
  (CI: repo variable). CI auth: `NEON_API_KEY` secret.
- `NEON_BRANCH` in `.env.local` is `production`, the default branch: commands
  without `--branch` hit production.
