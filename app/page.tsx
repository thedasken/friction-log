import Link from "next/link"

import { signOut } from "@/app/actions/auth"
import { CaptureComposer } from "@/app/capture-composer"
import { FrictionFeed } from "@/app/friction-feed"
import { Button, buttonVariants } from "@/components/ui/button"
import { requireOwner } from "@/lib/auth/owner"
import { listFrictions, listProjects } from "@/lib/friction-log"

export default async function HomePage() {
  await requireOwner()
  const [frictions, projects] = await Promise.all([
    listFrictions(),
    listProjects(),
  ])

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="font-medium">Friction Log</h1>
        <div className="flex items-center gap-1">
          <Link
            href="/projects"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Projets
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              Se déconnecter
            </Button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 flex-col pb-40 md:pb-0">
        <FrictionFeed
          frictions={frictions.map((f) => ({
            id: f.id,
            text: f.text,
            impact: f.impact,
            projectId: f.projectId,
            createdAt: f.createdAt.toISOString(),
          }))}
          projects={projects}
        />
        <CaptureComposer projects={projects} />
      </main>
    </div>
  )
}
