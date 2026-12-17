"use client"

import Link from "next/link"
import { useState, useSyncExternalStore, useTransition } from "react"

import {
  deleteFrictionAction,
  editFrictionAction,
  reopenFrictionAction,
  resolveFrictionAction,
  type ActionResult,
} from "@/app/actions/frictions"
import { Button } from "@/components/ui/button"
import { ProjectSelect, useProjectOptions } from "@/app/project-select"
import type { Impact, Project } from "@/lib/friction-log"

export type FeedFriction = {
  id: string
  text: string
  impact: Impact
  projectId: string | null
  createdAt: string
  resolved: boolean
}

const subscribe = () => () => {}

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
})
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
})

function groupByDay(frictions: FeedFriction[]) {
  // Input is already newest first; Map keeps insertion order.
  const groups = new Map<string, FeedFriction[]>()
  for (const friction of frictions) {
    const day = dayFormat.format(new Date(friction.createdAt))
    groups.set(day, [...(groups.get(day) ?? []), friction])
  }
  return [...groups]
}

function FrictionItem({
  friction,
  projects,
}: {
  friction: FeedFriction
  projects: Project[]
}) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [text, setText] = useState(friction.text)
  const [impact, setImpact] = useState(friction.impact)
  const [projectId, setProjectId] = useState(friction.projectId)
  const [options, addOption] = useProjectOptions(projects)
  const projectName = projects.find((p) => p.id === friction.projectId)?.name
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function run(operation: () => Promise<ActionResult>, onDone?: () => void) {
    startTransition(async () => {
      const result = await operation()
      if (result.ok) {
        setError(null)
        onDone?.()
      } else {
        setError(result.error)
      }
    })
  }

  function startEditing() {
    setText(friction.text)
    setImpact(friction.impact)
    setProjectId(friction.projectId)
    setError(null)
    setEditing(true)
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-2 px-3 py-2">
        <textarea
          autoFocus
          rows={2}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Modifier la friction"
          className="w-full resize-none rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex flex-wrap items-center gap-2">
          <ProjectSelect
            projects={options}
            value={projectId}
            onChange={setProjectId}
            onCreated={addOption}
            label="Projet de la friction"
            size="sm"
          />
          <Button
            type="button"
            size="sm"
            variant={impact === "high" ? "default" : "outline"}
            aria-pressed={impact === "high"}
            onClick={() => setImpact(impact === "high" ? "low" : "high")}
          >
            Impact élevé
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () => editFrictionAction(friction.id, text, impact, projectId),
                () => setEditing(false)
              )
            }
          >
            Valider
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setEditing(false)}
          >
            Annuler
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </li>
    )
  }

  return (
    <li className="flex flex-col gap-2 px-3 py-2">
      <div className="flex gap-3">
        <time
          dateTime={friction.createdAt}
          className="shrink-0 text-sm text-muted-foreground tabular-nums"
        >
          {timeFormat.format(new Date(friction.createdAt))}
        </time>
        <p className="break-words whitespace-pre-wrap">
          <span
            className={
              friction.impact === "high"
                ? "mr-2 rounded bg-destructive/10 px-1.5 py-0.5 text-xs font-medium text-destructive"
                : "mr-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
            }
          >
            {friction.impact === "high" ? "Impact élevé" : "Impact faible"}
          </span>
          {friction.resolved && (
            <span className="mr-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              Résolue
            </span>
          )}
          {projectName && (
            <span className="mr-2 rounded border px-1.5 py-0.5 text-xs">
              {projectName}
            </span>
          )}
          {friction.text}
        </p>
      </div>
      {confirmingDelete ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Supprimer cette friction ?</span>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => run(() => deleteFrictionAction(friction.id))}
          >
            Confirmer la suppression
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setConfirmingDelete(false)}
          >
            Annuler
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={startEditing}
          >
            Modifier
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() =>
              run(() =>
                friction.resolved
                  ? reopenFrictionAction(friction.id)
                  : resolveFrictionAction(friction.id)
              )
            }
          >
            {friction.resolved ? "Rouvrir" : "Résolue"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setConfirmingDelete(true)}
          >
            Supprimer
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  )
}

export function FrictionFeed({
  frictions,
  projects,
  filtered,
}: {
  filtered: boolean
  frictions: FeedFriction[]
  projects: Project[]
}) {
  // Days and times depend on the browser's timezone, so render them only
  // after hydration to avoid a server/client mismatch.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

  if (frictions.length === 0 && filtered) {
    return (
      <p className="px-4 py-16 text-center text-muted-foreground">
        Aucune friction ne correspond à ces filtres.{" "}
        <Link href="/" replace className="underline">
          Réinitialiser les filtres
        </Link>
      </p>
    )
  }
  if (frictions.length === 0) {
    return (
      <p className="px-4 py-16 text-center text-muted-foreground">
        Aucune friction pour l’instant. Note la première avec le champ de
        saisie.
      </p>
    )
  }
  if (!hydrated) return null

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-4">
      {groupByDay(frictions).map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground capitalize">
            {day}
          </h2>
          <ul className="flex flex-col divide-y rounded-md border">
            {items.map((friction) => (
              <FrictionItem
                key={friction.id}
                friction={friction}
                projects={projects}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
