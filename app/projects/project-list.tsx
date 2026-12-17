"use client"

import { useState, useTransition } from "react"

import {
  deleteProjectAction,
  renameProjectAction,
} from "@/app/actions/frictions"
import { forgetProject } from "@/app/last-project"
import { Button } from "@/components/ui/button"
import type { ProjectSummary } from "@/lib/friction-log"

function frictionCount(count: number) {
  return count === 1 ? "1 friction" : `${count} frictions`
}

export function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  if (projects.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Aucun projet pour l’instant. Crée-en un depuis la capture.
      </p>
    )
  }
  return (
    <ul className="divide-y">
      {projects.map((project) => (
        <ProjectRow key={project.id} project={project} />
      ))}
    </ul>
  )
}

function ProjectRow({ project }: { project: ProjectSummary }) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view")
  const [name, setName] = useState(project.name)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function reset() {
    setMode("view")
    setError(null)
  }

  function rename(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await renameProjectAction(project.id, name)
      if (result.ok) reset()
      else setError(result.error)
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteProjectAction(project.id)
      if (result.ok) forgetProject(project.id)
      else setError(result.error)
    })
  }

  if (mode === "rename") {
    return (
      <li className="py-3">
        <form onSubmit={rename} className="flex flex-col gap-2">
          <input
            autoFocus
            aria-label="Nom du projet"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
            aria-invalid={error !== null}
            className="rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={reset}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              Enregistrer
            </Button>
          </div>
        </form>
      </li>
    )
  }

  if (mode === "delete") {
    return (
      <li className="flex flex-col gap-2 py-3">
        <p>
          Supprimer le projet « {project.name} » ?{" "}
          {project.frictionCount === 0
            ? "Aucune friction n’est concernée."
            : `${frictionCount(project.frictionCount)} ${project.frictionCount === 1 ? "restera" : "resteront"} dans le journal, sans projet.`}
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={reset}>
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={remove}
          >
            Supprimer
          </Button>
        </div>
      </li>
    )
  }

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate">{project.name}</p>
        <p className="text-sm text-muted-foreground">
          {frictionCount(project.frictionCount)}
        </p>
      </div>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setName(project.name)
            setMode("rename")
          }}
        >
          Renommer
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setMode("delete")}
        >
          Supprimer
        </Button>
      </div>
    </li>
  )
}
