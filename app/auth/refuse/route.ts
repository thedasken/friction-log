import { redirect } from "next/navigation"

import { auth } from "@/lib/auth/server"
import { checkOwner } from "@/lib/auth/owner"
import { REFUSED_SIGN_IN_URL } from "@/lib/auth/paths"

// Signs out an authenticated identity that isn't the owner. The owner (or an
// anonymous visitor) is never signed out here, so this GET can't be abused to
// log the owner out.
export async function GET() {
  const check = await checkOwner()
  if (check.status === "owner") redirect("/")
  if (check.status === "refused") await auth.signOut()
  redirect(REFUSED_SIGN_IN_URL)
}
