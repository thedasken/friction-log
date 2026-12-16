import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { checkOwner } from "@/lib/auth/owner"
import { REFUSE_PATH } from "@/lib/auth/paths"

import { GitHubSignInButton } from "./github-sign-in-button"

export const metadata: Metadata = { title: "Connexion · Friction Log" }

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>
}) {
  const check = await checkOwner()
  if (check.status === "owner") redirect("/")
  if (check.status === "refused") redirect(REFUSE_PATH)

  const { erreur } = await searchParams

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="flex w-full max-w-xs flex-col gap-6 text-center">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium">Friction Log</h1>
          <p className="text-sm text-muted-foreground">
            Connectez-vous pour noter vos Frictions.
          </p>
        </div>
        {erreur === "refuse" && (
          <p role="alert" className="text-sm text-destructive">
            Ce compte n&apos;est pas autorisé à accéder à Friction Log.
          </p>
        )}
        <GitHubSignInButton />
      </div>
    </main>
  )
}
