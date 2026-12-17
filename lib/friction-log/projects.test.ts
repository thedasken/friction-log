import { beforeEach, describe, expect, it } from "vitest"

import {
  captureFriction,
  createProject,
  deleteProject,
  DuplicateProjectNameError,
  editFriction,
  EmptyProjectNameError,
  listFrictions,
  listProjects,
  ProjectNotFoundError,
  renameProject,
  resolveFriction,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

beforeEach(resetDatabase)

describe("createProject", () => {
  it("creates a Project with a trimmed name and lists it", async () => {
    const project = await createProject({ name: "  Acme  " })

    expect(project.name).toBe("Acme")
    expect(await listProjects()).toEqual([{ ...project, frictionCount: 0 }])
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

describe("renameProject", () => {
  it("renames a Project, trimmed, and its Frictions carry the new name", async () => {
    const project = await createProject({ name: "Acme" })
    await captureFriction({ text: "x", projectId: project.id })

    const renamed = await renameProject(project.id, { name: "  Globex " })

    expect(renamed).toEqual({ id: project.id, name: "Globex" })
    const [friction] = await listFrictions()
    expect(friction.projectId).toBe(project.id)
    expect((await listProjects())[0].name).toBe("Globex")
  })

  it("rejects an empty name and keeps the old one", async () => {
    const project = await createProject({ name: "Acme" })

    await expect(
      renameProject(project.id, { name: "  " })
    ).rejects.toBeInstanceOf(EmptyProjectNameError)
    expect((await listProjects())[0].name).toBe("Acme")
  })

  it("rejects a name used by another Project, ignoring case and spaces", async () => {
    await createProject({ name: "Acme" })
    const other = await createProject({ name: "Globex" })

    await expect(
      renameProject(other.id, { name: " aCME " })
    ).rejects.toBeInstanceOf(DuplicateProjectNameError)
  })

  it("lets a Project change only the case of its own name", async () => {
    const project = await createProject({ name: "acme" })

    expect((await renameProject(project.id, { name: "Acme" })).name).toBe(
      "Acme"
    )
  })

  it("rejects an unknown or malformed id", async () => {
    await expect(
      renameProject("00000000-0000-0000-0000-000000000000", { name: "A" })
    ).rejects.toBeInstanceOf(ProjectNotFoundError)
    await expect(renameProject("nope", { name: "A" })).rejects.toBeInstanceOf(
      ProjectNotFoundError
    )
  })
})

describe("deleteProject", () => {
  it("returns the affected count and leaves those Frictions with no Project", async () => {
    const project = await createProject({ name: "Acme" })
    const other = await createProject({ name: "Globex" })
    const resolved = await captureFriction({
      text: "a",
      projectId: project.id,
    })
    await resolveFriction(resolved.id)
    await captureFriction({ text: "b", projectId: project.id })
    await captureFriction({ text: "c", projectId: other.id })

    const affected = await deleteProject(project.id)

    expect(affected).toBe(2)
    expect((await listProjects()).map((p) => p.name)).toEqual(["Globex"])
    const frictions = await listFrictions()
    expect(frictions.map((f) => [f.text, f.projectId])).toEqual([
      ["c", other.id],
      ["b", null],
    ])
  })

  it("rejects capturing or editing with the id of a deleted Project", async () => {
    const project = await createProject({ name: "Acme" })
    const { id } = await captureFriction({ text: "x" })
    await deleteProject(project.id)

    await expect(
      captureFriction({ text: "y", projectId: project.id })
    ).rejects.toBeInstanceOf(ProjectNotFoundError)
    await expect(
      editFriction(id, { projectId: project.id })
    ).rejects.toBeInstanceOf(ProjectNotFoundError)
  })

  it("returns 0 for a Project with no Frictions", async () => {
    const project = await createProject({ name: "Acme" })

    expect(await deleteProject(project.id)).toBe(0)
  })

  it("rejects an unknown or malformed id", async () => {
    await expect(
      deleteProject("00000000-0000-0000-0000-000000000000")
    ).rejects.toBeInstanceOf(ProjectNotFoundError)
    await expect(deleteProject("nope")).rejects.toBeInstanceOf(
      ProjectNotFoundError
    )
  })
})

describe("listProjects with counts", () => {
  it("counts every Friction of a Project, Resolved ones included", async () => {
    const acme = await createProject({ name: "Acme" })
    await createProject({ name: "Empty" })
    const done = await captureFriction({ text: "a", projectId: acme.id })
    await resolveFriction(done.id)
    await captureFriction({ text: "b", projectId: acme.id })
    await captureFriction({ text: "no project" })

    expect(await listProjects()).toEqual([
      { id: acme.id, name: "Acme", frictionCount: 2 },
      { id: expect.any(String), name: "Empty", frictionCount: 0 },
    ])
  })
})
