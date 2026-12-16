import { Button } from "@/components/ui/button"
import { signOut } from "@/app/actions/auth"
import { requireOwner } from "@/lib/auth/owner"

export default async function HomePage() {
  await requireOwner()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="font-medium">Friction Log</h1>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Se déconnecter
          </Button>
        </form>
      </header>
      <main className="flex-1" />
    </div>
  )
}
