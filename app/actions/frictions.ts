"use server"

import { revalidatePath } from "next/cache"

import { requireOwner } from "@/lib/auth/owner"
import { captureFriction, EmptyFrictionTextError } from "@/lib/friction-log"

export type CaptureResult = { ok: true } | { ok: false; error: string }

export async function captureFrictionAction(
  text: string
): Promise<CaptureResult> {
  await requireOwner()
  try {
    await captureFriction({ text })
  } catch (error) {
    if (error instanceof EmptyFrictionTextError) {
      return { ok: false, error: "Écris quelque chose avant d’enregistrer." }
    }
    throw error
  }
  revalidatePath("/")
  return { ok: true }
}
