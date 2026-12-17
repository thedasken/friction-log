import Link from "next/link"

import { signOut } from "@/app/actions/auth"
import { CaptureComposer } from "@/app/capture-composer"
import { ExportActions } from "@/app/export-actions"
import { FeedFilters, isFiltered, parseFilters } from "@/app/feed-filters"
import { FrictionFeed } from "@/app/friction-feed"
import { Button, buttonVariants } from "@/components/ui/button"
import { requireOwner } from "@/lib/auth/owner"
import { listFrictions, listProjects } from "@/lib/friction-log"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  await requireOwner()
  const parsed = parseFilters(await searchParams)
  const projects = await listProjects()
  // A stale bookmark may name a deleted Project: ignore it rather than show
  // an empty feed with no active chip.
  const filters =
    parsed.projectId &&
    parsed.projectId !== "none" &&
    !projects.some((p) => p.id === parsed.projectId)
      ? { ...parsed, projectId: undefined }
      : parsed
  const frictions = await listFrictions(filters)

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
        <FeedFilters filters={filters} projects={projects} />
        <ExportActions filters={filters} />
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
