import Link from "next/link"

import { signOut } from "@/app/actions/auth"
import { Button, buttonVariants } from "@/components/ui/button"
import { requireOwner } from "@/lib/auth/owner"
import { getExportPrompt } from "@/lib/friction-log"

import { ExportPromptForm } from "./export-prompt-form"
import { ThemeSelect } from "./theme-select"

export default async function SettingsPage() {
  await requireOwner()
  const prompt = await getExportPrompt()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="font-medium">Réglages</h1>
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Retour au journal
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-4">
        <ExportPromptForm initialPrompt={prompt} />
        <ThemeSelect />
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Se déconnecter
          </Button>
        </form>
      </main>
    </div>
  )
}
