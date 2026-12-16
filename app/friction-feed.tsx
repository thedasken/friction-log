"use client"

import { useSyncExternalStore } from "react"

export type FeedFriction = { id: string; text: string; createdAt: string }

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

export function FrictionFeed({ frictions }: { frictions: FeedFriction[] }) {
  // Days and times depend on the browser's timezone, so render them only
  // after hydration to avoid a server/client mismatch.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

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
              <li key={friction.id} className="flex gap-3 px-3 py-2">
                <time
                  dateTime={friction.createdAt}
                  className="shrink-0 text-sm text-muted-foreground tabular-nums"
                >
                  {timeFormat.format(new Date(friction.createdAt))}
                </time>
                <p className="break-words whitespace-pre-wrap">
                  {friction.text}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
