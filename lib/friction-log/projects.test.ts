import { beforeEach, describe, expect, it } from "vitest"

import {
  captureFriction,
  createProject,
  DuplicateProjectNameError,
  editFriction,
  EmptyProjectNameError,
  listFrictions,
  listProjects,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

beforeEach(resetDatabase)

describe("createProject", () => {
  it("creates a Project with a trimmed name and lists it", async () => {
    const project = await createProject({ name: "  Acme  " })

    expect(project.name).toBe("Acme")
    expect(await listProjects()).toEqual([project])
  })

  it("rejects an empty or whitespace-only name", async () => {
    await expect(createProject({ name: "   " })).rejects.toBeInstanceOf(
      EmptyProjectNameError
    )
  })

  it("rejects a duplicate name regardless of case and surrounding whitespace", async () => {
    await createProject({ name: "Acme" })

    await expect(createProject({ name: "  aCME " })).rejects.toBeInstanceOf(
      DuplicateProjectNameError
    )
    expect(await listProjects()).toHaveLength(1)
  })
})

describe("listProjects", () => {
  it("orders Projects by name, case-insensitively", async () => {
    await createProject({ name: "beta" })
    await createProject({ name: "Alpha" })

    expect((await listProjects()).map((p) => p.name)).toEqual(["Alpha", "beta"])
  })
})

describe("Friction with a Project", () => {
  it("captures a Friction attached to a Project", async () => {
    const project = await createProject({ name: "Acme" })

    const friction = await captureFriction({
      text: "slow build",
      projectId: project.id,
    })

    expect(friction.projectId).toBe(project.id)
  })

  it("edits a Friction to attach, change and clear its Project", async () => {
    const a = await createProject({ name: "A" })
    const b = await createProject({ name: "B" })
    const { id } = await captureFriction({ text: "x" })

    expect((await editFriction(id, { projectId: a.id })).projectId).toBe(a.id)
    expect((await editFriction(id, { projectId: b.id })).projectId).toBe(b.id)
    expect((await editFriction(id, { projectId: null })).projectId).toBeNull()
  })

  it("leaves the Project alone when an edit omits it", async () => {
    const project = await createProject({ name: "A" })
    const { id } = await captureFriction({ text: "x", projectId: project.id })

    const edited = await editFriction(id, { text: "y" })

    expect(edited.projectId).toBe(project.id)
  })

  it("keeps the Friction in the list with its Project", async () => {
    const project = await createProject({ name: "A" })
    await captureFriction({ text: "x", projectId: project.id })

    expect((await listFrictions())[0].projectId).toBe(project.id)
  })
})
