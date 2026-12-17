"use client"

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react"

import { captureFrictionAction } from "@/app/actions/frictions"
import { ProjectSelect, useProjectOptions } from "@/app/project-select"
import { Button } from "@/components/ui/button"
import type { Project } from "@/lib/friction-log"

const LAST_PROJECT_KEY = "friction-log:last-project"
const LAST_PROJECT_EVENT = "friction-log:last-project"

function subscribeLastProject(callback: () => void) {
  window.addEventListener(LAST_PROJECT_EVENT, callback)
  return () => window.removeEventListener(LAST_PROJECT_EVENT, callback)
}

function rememberProject(projectId: string | null) {
  if (projectId) localStorage.setItem(LAST_PROJECT_KEY, projectId)
  else localStorage.removeItem(LAST_PROJECT_KEY)
  window.dispatchEvent(new Event(LAST_PROJECT_EVENT))
}

export function CaptureComposer({ projects }: { projects: Project[] }) {
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [highImpact, setHighImpact] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()
  const remembered = useSyncExternalStore(
    subscribeLastProject,
    () => localStorage.getItem(LAST_PROJECT_KEY),
    () => null
  )
  // A remembered Project that no longer exists is ignored.
  const [options, addOption] = useProjectOptions(projects)
  const projectId = options.some((p) => p.id === remembered) ? remembered : null
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(false), 2000)
    return () => clearTimeout(timer)
  }, [saved])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaved(false)
    startTransition(async () => {
      const result = await captureFrictionAction(
        text,
        highImpact ? "high" : "low",
        projectId
      )
      if (result.ok) {
        setText("")
        setHighImpact(false)
        setError(null)
        setSaved(true)
      } else {
        setError(result.error)
      }
      textareaRef.current?.focus()
    })
  }

  return (
    <form
      onSubmit={submit}
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:sticky md:top-0 md:bottom-auto md:order-first md:border-t-0 md:border-b md:pb-3"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
        <textarea
          ref={textareaRef}
          autoFocus
          rows={2}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError(null)
          }}
          placeholder="Qu’est-ce qui t’a frotté ?"
          aria-label="Nouvelle friction"
          aria-invalid={error !== null}
          className="w-full resize-none rounded-md border bg-transparent px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex items-center justify-between gap-3">
          <p
            role="status"
            className={
              error
                ? "text-sm text-destructive"
                : "text-sm text-muted-foreground"
            }
          >
            {error ?? (saved ? "Friction enregistrée" : "")}
          </p>
          <div className="flex items-center gap-2">
            <ProjectSelect
              projects={options}
              value={projectId}
              onChange={rememberProject}
              onCreated={addOption}
              label="Projet"
            />
            <Button
              type="button"
              variant={highImpact ? "default" : "outline"}
              aria-pressed={highImpact}
              onClick={() => setHighImpact((value) => !value)}
            >
              Impact élevé
            </Button>
            <Button type="submit" disabled={pending}>
              Enregistrer
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
