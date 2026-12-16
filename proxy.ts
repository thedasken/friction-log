import { SIGN_IN_PATH } from "@/lib/auth/paths"
import { auth } from "@/lib/auth/server"

// Optimistic gate: no session cookie → sign-in screen, for every page, Server
// Action and Route Handler. The owner allowlist itself is enforced server-side
// by `requireOwner` / `ownerOrErrorResponse` (lib/auth/owner.ts).
export default auth.middleware({ loginUrl: SIGN_IN_PATH })

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
