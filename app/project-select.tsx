"use client"

import { useState, useTransition } from "react"
import { createPortal } from "react-dom"

import { createProjectAction } from "@/app/actions/frictions"
import { Button } from "@/components/ui/button"
import type { Project } from "@/lib/friction-log"

const NEW_PROJECT = "__new__"

/**
 * Optional Project select. Choosing "+ Nouveau projet" opens a name-only
 * modal; on success the new Project is added and selected.
 */
export function ProjectSelect({
  projects,
  value,
  onChange,
  label,
  size = "base",
}: {
  projects: Project[]
  value: string | null
  onChange: (projectId: string | null) => void
  label: string
  size?: "base" | "sm"
}) {
  const [created, setCreated] = useState<Project[]>([])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const known = new Set(projects.map((p) => p.id))
  const options = [...projects, ...created.filter((p) => !known.has(p.id))]

  function close() {
    setOpen(false)
    setName("")
    setError(null)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    event.stopPropagation() // React bubbles through portals to the outer form
    startTransition(async () => {
      const result = await createProjectAction(name)
      if (result.ok) {
        setCreated((list) => [...list, result.project])
        onChange(result.project.id)
        close()
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <>
      <select
        aria-label={label}
        value={value ?? ""}
        onChange={(event) => {
          if (event.target.value === NEW_PROJECT) {
            setOpen(true)
          } else {
            onChange(event.target.value || null)
          }
        }}
        className={`min-w-0 rounded-md border bg-background px-2 ${size === "sm" ? "h-7 text-sm" : "h-9 text-base"}`}
      >
        <option value="">Aucun projet</option>
        {options.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
        <option value={NEW_PROJECT}>+ Nouveau projet</option>
      </select>
      {open &&
        // Portal: the select lives inside other forms, and forms cannot nest.
        createPortal(
          <dialog
            ref={(element) => {
              if (element && !element.open) element.showModal()
            }}
            aria-label="Nouveau projet"
            onClose={() => setOpen(false)}
            className="m-auto w-full max-w-sm rounded-md border bg-background p-4 text-foreground backdrop:bg-black/40"
          >
            <form onSubmit={submit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-sm">
                Nom du projet
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setError(null)
                  }}
                  aria-invalid={error !== null}
                  className="rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={close}>
                  Annuler
                </Button>
                <Button type="submit" disabled={pending}>
                  Créer
                </Button>
              </div>
            </form>
          </dialog>,
          document.body
        )}
    </>
  )
}
