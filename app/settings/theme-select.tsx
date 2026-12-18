"use client"

import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { Field, FieldLabel } from "@/components/ui/field"

const subscribe = () => () => {}

export function ThemeSelect() {
  const { theme, setTheme } = useTheme()
  // The saved preference is only available in the browser.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

  return (
    <Field data-disabled={!hydrated}>
      <FieldLabel htmlFor="theme">Thème</FieldLabel>
      <select
        id="theme"
        value={hydrated ? theme : "system"}
        onChange={(event) => setTheme(event.currentTarget.value)}
        disabled={!hydrated}
        className="h-9 max-w-48 rounded-md border bg-background px-2 text-base"
      >
        <option value="system">Système</option>
        <option value="light">Clair</option>
        <option value="dark">Sombre</option>
      </select>
    </Field>
  )
}
