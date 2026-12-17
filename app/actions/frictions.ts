"use server"

import { revalidatePath } from "next/cache"

import { requireOwner } from "@/lib/auth/owner"
import {
  captureFriction,
  deleteFriction,
  editFriction,
  EmptyFrictionTextError,
  FrictionNotFoundError,
  reopenFriction,
  resolveFriction,
  type Impact,
} from "@/lib/friction-log"

export type ActionResult = { ok: true } | { ok: false; error: string }

const EMPTY_TEXT = "Écris quelque chose avant d’enregistrer."
const NOT_FOUND = "Cette friction n’existe plus."

async function run(operation: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await operation()
  } catch (error) {
    if (error instanceof EmptyFrictionTextError) {
      return { ok: false, error: EMPTY_TEXT }
    }
    if (error instanceof FrictionNotFoundError) {
      revalidatePath("/")
      return { ok: false, error: NOT_FOUND }
    }
    throw error
  }
  revalidatePath("/")
  return { ok: true }
}

export async function captureFrictionAction(
  text: string,
  impact: Impact = "low"
): Promise<ActionResult> {
  await requireOwner()
  return run(() => captureFriction({ text, impact }))
}

export async function editFrictionAction(
  id: string,
  text: string,
  impact: Impact
): Promise<ActionResult> {
  await requireOwner()
  return run(() => editFriction(id, { text, impact }))
}

export async function deleteFrictionAction(id: string): Promise<ActionResult> {
  await requireOwner()
  return run(() => deleteFriction(id))
}

export async function resolveFrictionAction(id: string): Promise<ActionResult> {
  await requireOwner()
  return run(() => resolveFriction(id))
}

export async function reopenFrictionAction(id: string): Promise<ActionResult> {
  await requireOwner()
  return run(() => reopenFriction(id))
}
