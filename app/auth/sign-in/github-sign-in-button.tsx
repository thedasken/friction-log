"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth/client"

export function GitHubSignInButton() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function signIn() {
    setPending(true)
    setError(false)
    try {
      const { error } = await authClient.signIn.social({
        provider: "github",
        callbackURL: "/",
      })
      if (error) throw error
    } catch {
      setError(true)
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button size="lg" onClick={signIn} disabled={pending}>
        {pending ? "Redirection…" : "Se connecter avec GitHub"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          La connexion a échoué. Réessayez.
        </p>
      )}
    </div>
  )
}
