import Link from "next/link"

import { ProjectList } from "@/app/projects/project-list"
import { buttonVariants } from "@/components/ui/button"
import { requireOwner } from "@/lib/auth/owner"
import { listProjects } from "@/lib/friction-log"

export default async function ProjectsPage() {
  await requireOwner()
  const projects = await listProjects()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="font-medium">Projets</h1>
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Retour au journal
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-4">
        <ProjectList projects={projects} />
      </main>
    </div>
  )
}
