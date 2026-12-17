"use client"

import { useState, useTransition } from "react"

import { buildExportAction } from "@/app/actions/export"
import { Button } from "@/components/ui/button"
import type { FrictionFilters } from "@/lib/friction-log"

/** Copies the Export (prompt + JSON) or downloads its JSON. */
export function ExportActions({ filters }: { filters: FrictionFilters }) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  // The feed shows open Frictions unless told otherwise; export what it shows.
  const request = () =>
    buildExportAction(
      { ...filters, status: filters.status ?? "open" },
      Intl.DateTimeFormat().resolvedOptions().timeZone
    )

  function copy() {
    startTransition(async () => {
      setMessage(null)
      try {
        const { text } = await request()
        await navigator.clipboard.writeText(text)
        setMessage("Export copié")
      } catch {
        setMessage("Copie impossible")
      }
    })
  }

  function download() {
    startTransition(async () => {
      setMessage(null)
      try {
        const { json } = await request()
        const url = URL.createObjectURL(
          new Blob([json], { type: "application/json" })
        )
        const link = document.createElement("a")
        link.href = url
        link.download = `friction-log-${new Date().toISOString().slice(0, 10)}.json`
        link.click()
        URL.revokeObjectURL(url)
        setMessage("Export téléchargé")
      } catch {
        setMessage("Téléchargement impossible")
      }
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-4 pt-3">
      <Button size="sm" disabled={pending} onClick={copy}>
        Copier l’export
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={download}>
        Télécharger le JSON
      </Button>
      <span aria-live="polite" className="text-sm text-muted-foreground">
        {message}
      </span>
    </div>
  )
}
