"use server"

import { revalidatePath } from "next/cache"

import { requireOwner } from "@/lib/auth/owner"
import { EmptyExportPromptError, setExportPrompt } from "@/lib/friction-log"

type PromptResult =
  { ok: true; message: string } | { ok: false; message: string }

export async function updateExportPrompt(
  formData: FormData
): Promise<PromptResult> {
  await requireOwner()

  const reset = formData.get("intent") === "reset"
  const value = formData.get("prompt")
  const prompt = typeof value === "string" ? value : ""

  try {
    await setExportPrompt(reset ? null : prompt)
  } catch (error) {
    if (error instanceof EmptyExportPromptError) {
      return { ok: false, message: "Saisis une consigne d’analyse." }
    }
    throw error
  }

  revalidatePath("/settings")
  return {
    ok: true,
    message: reset ? "Consigne par défaut rétablie." : "Consigne enregistrée.",
  }
}
