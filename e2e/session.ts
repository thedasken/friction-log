import type { BrowserContext } from "@playwright/test"
import { SignJWT } from "jose"

export const E2E_OWNER_EMAIL = "owner@e2e.friction-log.test"

const COOKIE_PREFIX = "__Secure-neon-auth"

/**
 * Signs the owner in without GitHub: Neon Auth's server reads a signed
 * `session_data` cookie (HS256, `NEON_AUTH_COOKIE_SECRET`) before it ever calls
 * the auth service, so a forged one is accepted by `auth.getSession()` and the
 * proxy. The `session_token` is a placeholder; it is only checked for presence.
 */
export async function signInAsOwner(context: BrowserContext): Promise<void> {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET
  if (!secret) throw new Error("NEON_AUTH_COOKIE_SECRET is not set")

  const now = new Date()
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000)
  const userId = "e2e-owner"
  const sessionData = await new SignJWT({
    session: {
      id: "e2e-session",
      token: "e2e-token",
      userId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    },
    user: {
      id: userId,
      email: E2E_OWNER_EMAIL,
      emailVerified: true,
      name: "E2E Owner",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .setSubject(userId)
    .sign(new TextEncoder().encode(secret))

  const cookie = {
    domain: "localhost",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "Lax" as const,
    expires: Math.floor(expiresAt.getTime() / 1000),
  }
  await context.addCookies([
    { ...cookie, name: `${COOKIE_PREFIX}.session_token`, value: "e2e-token" },
    {
      ...cookie,
      name: `${COOKIE_PREFIX}.local.session_data`,
      value: sessionData,
    },
  ])
}
