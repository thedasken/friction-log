"use server"

import { revalidatePath } from "next/cache"

import { requireOwner } from "@/lib/auth/owner"
import {
  captureFriction,
  createProject,
  deleteFriction,
  deleteProject,
  DuplicateProjectNameError,
  editFriction,
  EmptyFrictionTextError,
  EmptyProjectNameError,
  FrictionNotFoundError,
  ProjectNotFoundError,
  renameProject,
  reopenFriction,
  resolveFriction,
  type Impact,
  type Project,
} from "@/lib/friction-log"

export type ActionResult = { ok: true } | { ok: false; error: string }

const EMPTY_TEXT = "Écris quelque chose avant d’enregistrer."
const EMPTY_PROJECT_NAME = "Donne un nom au projet."
const DUPLICATE_PROJECT = "Ce projet existe déjà."
const PROJECT_NOT_FOUND = "Ce projet n’existe plus."
const NOT_FOUND = "Cette friction n’existe plus."

function revalidateAll() {
  revalidatePath("/")
  revalidatePath("/projects")
}

async function run(operation: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await operation()
  } catch (error) {
    if (error instanceof EmptyFrictionTextError) {
      return { ok: false, error: EMPTY_TEXT }
    }
    if (error instanceof EmptyProjectNameError) {
      return { ok: false, error: EMPTY_PROJECT_NAME }
    }
    if (error instanceof DuplicateProjectNameError) {
      return { ok: false, error: DUPLICATE_PROJECT }
    }
    if (error instanceof FrictionNotFoundError) {
      revalidatePath("/")
      return { ok: false, error: NOT_FOUND }
    }
    if (error instanceof ProjectNotFoundError) {
      revalidateAll()
      return { ok: false, error: PROJECT_NOT_FOUND }
    }
    throw error
  }
  revalidateAll()
  return { ok: true }
}

export async function captureFrictionAction(
  text: string,
  impact: Impact = "low",
  projectId: string | null = null
): Promise<ActionResult> {
  await requireOwner()
  return run(() => captureFriction({ text, impact, projectId }))
}

export async function editFrictionAction(
  id: string,
  text: string,
  impact: Impact,
  projectId: string | null
): Promise<ActionResult> {
  await requireOwner()
  return run(() => editFriction(id, { text, impact, projectId }))
}

export async function createProjectAction(
  name: string
): Promise<{ ok: true; project: Project } | { ok: false; error: string }> {
  await requireOwner()
  let project: Project | undefined
  const result = await run(async () => {
    project = await createProject({ name })
  })
  return result.ok ? { ok: true, project: project! } : result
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

export async function renameProjectAction(
  id: string,
  name: string
): Promise<ActionResult> {
  await requireOwner()
  return run(() => renameProject(id, { name }))
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  await requireOwner()
  return run(() => deleteProject(id))
}
