import "server-only"

import { redirect } from "next/navigation"

import { REFUSE_PATH, SIGN_IN_PATH } from "@/lib/auth/paths"
import { auth } from "@/lib/auth/server"
import { isAllowedIdentity } from "@/lib/friction-log"

export type Owner = { id: string; email: string; name: string | null }

type OwnerCheck =
  | { status: "owner"; owner: Owner }
  | { status: "anonymous" }
  | { status: "refused" }

export async function checkOwner(): Promise<OwnerCheck> {
  const { data } = await auth.getSession()
  const user = data?.user
  if (!user) return { status: "anonymous" }
  // An unverified email proves nothing (e.g. an email/password sign-up using
  // the owner's address), so only a provider-verified email can match.
  if (!user.emailVerified || !isAllowedIdentity(user.email)) {
    return { status: "refused" }
  }
  return {
    status: "owner",
    owner: { id: user.id, email: user.email, name: user.name ?? null },
  }
}

/**
 * Guard for pages and Server Actions: returns the owner or redirects
 * (to sign-in when anonymous, to the sign-out-and-refuse route otherwise).
 */
export async function requireOwner(): Promise<Owner> {
  const check = await checkOwner()
  if (check.status === "anonymous") redirect(SIGN_IN_PATH)
  if (check.status === "refused") redirect(REFUSE_PATH)
  return check.owner
}

/**
 * Guard for Route Handlers: returns the owner, or a 401/403 response to
 * send back as is. A refused identity is also signed out.
 */
export async function ownerOrErrorResponse(): Promise<Owner | Response> {
  const check = await checkOwner()
  if (check.status === "owner") return check.owner
  if (check.status === "refused") {
    await auth.signOut()
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }
  return Response.json({ error: "Unauthorized" }, { status: 401 })
}
