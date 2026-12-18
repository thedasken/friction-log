"use client"

import { useActionState, useState } from "react"

import { updateExportPrompt } from "@/app/actions/settings"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

export function ExportPromptForm({ initialPrompt }: { initialPrompt: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [result, submit, pending] = useActionState(
    async (
      _previous: Awaited<ReturnType<typeof updateExportPrompt>> | null,
      formData: FormData
    ) => {
      const next = await updateExportPrompt(formData)
      if (next.ok) setDraft(null)
      return next
    },
    null
  )
  const error = result?.ok === false

  return (
    <form action={submit}>
      <FieldGroup>
        <Field data-invalid={error} data-disabled={pending}>
          <FieldLabel htmlFor="export-prompt">
            Consigne d’analyse de l’export
          </FieldLabel>
          <FieldDescription id="export-prompt-description">
            Cette consigne précède les frictions au format JSON dans l’export
            copié.
          </FieldDescription>
          <Textarea
            id="export-prompt"
            name="prompt"
            value={draft ?? initialPrompt}
            onChange={(event) => setDraft(event.currentTarget.value)}
            disabled={pending}
            aria-invalid={error}
            aria-describedby={
              error
                ? "export-prompt-description export-prompt-error"
                : "export-prompt-description"
            }
            className="max-h-80 min-h-32"
          />
          {error && (
            <FieldError id="export-prompt-error">{result.message}</FieldError>
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            Enregistrer
          </Button>
          <Button
            type="submit"
            name="intent"
            value="reset"
            variant="outline"
            disabled={pending}
          >
            Rétablir la consigne par défaut
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {!pending && result?.ok ? result.message : null}
        </p>
      </FieldGroup>
    </form>
  )
}
