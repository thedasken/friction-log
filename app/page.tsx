import { signOut } from "@/app/actions/auth"
import { CaptureComposer } from "@/app/capture-composer"
import { FeedFilters, isFiltered, parseFilters } from "@/app/feed-filters"
import { FrictionFeed } from "@/app/friction-feed"
import { Button } from "@/components/ui/button"
import { requireOwner } from "@/lib/auth/owner"
import { listFrictions, listProjects } from "@/lib/friction-log"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireOwner()
  const filters = parseFilters(await searchParams)
  const [frictions, projects] = await Promise.all([
    listFrictions(filters),
    listProjects(),
  ])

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
      <main className="flex flex-1 flex-col pb-40 md:pb-0">
        <FeedFilters filters={filters} projects={projects} />
        <FrictionFeed
          filtered={isFiltered(filters)}
          frictions={frictions.map((f) => ({
            id: f.id,
            text: f.text,
            impact: f.impact,
            projectId: f.projectId,
            createdAt: f.createdAt.toISOString(),
            resolved: f.resolvedAt !== null,
          }))}
          projects={projects}
        />
        <CaptureComposer projects={projects} />
      </main>
    </div>
  )
}
