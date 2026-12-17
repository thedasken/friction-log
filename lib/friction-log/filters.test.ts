import { beforeEach, describe, expect, it } from "vitest"

import {
  captureFriction,
  createProject,
  listFrictions,
  resolveFriction,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

beforeEach(resetDatabase)

const texts = async (filters?: Parameters<typeof listFrictions>[0]) =>
  (await listFrictions(filters)).map((f) => f.text).sort()

describe("listFrictions status filter", () => {
  beforeEach(async () => {
    await captureFriction({ text: "open one" })
    const { id } = await captureFriction({ text: "done one" })
    await resolveFriction(id)
  })

  it("lists open Frictions by default", async () => {
    expect(await texts()).toEqual(["open one"])
    expect(await texts({ status: "open" })).toEqual(["open one"])
  })

  it("lists only Resolved Frictions", async () => {
    expect(await texts({ status: "resolved" })).toEqual(["done one"])
  })

  it("lists every Friction with status all", async () => {
    expect(await texts({ status: "all" })).toEqual(["done one", "open one"])
  })
})

describe("listFrictions impact filter", () => {
  it("keeps only the requested Impact", async () => {
    await captureFriction({ text: "bad", impact: "high" })
    await captureFriction({ text: "meh", impact: "low" })

    expect(await texts({ impact: "high" })).toEqual(["bad"])
    expect(await texts({ impact: "low" })).toEqual(["meh"])
  })
})

describe("listFrictions project filter", () => {
  it("keeps one Project's Frictions, or those with no Project", async () => {
    const a = await createProject({ name: "A" })
    const b = await createProject({ name: "B" })
    await captureFriction({ text: "in a", projectId: a.id })
    await captureFriction({ text: "in b", projectId: b.id })
    await captureFriction({ text: "nowhere" })

    expect(await texts({ projectId: a.id })).toEqual(["in a"])
    expect(await texts({ projectId: "none" })).toEqual(["nowhere"])
  })

  it("returns nothing for a malformed Project id", async () => {
    await captureFriction({ text: "x" })

    expect(await texts({ projectId: "nope" })).toEqual([])
  })
})

describe("listFrictions search", () => {
  it("matches text case-insensitively as a substring", async () => {
    await captureFriction({ text: "Slow Docker build" })
    await captureFriction({ text: "flaky test" })

    expect(await texts({ search: "docker" })).toEqual(["Slow Docker build"])
  })

  it("treats wildcard characters literally", async () => {
    await captureFriction({ text: "100% flaky" })
    await captureFriction({ text: "snake_case" })
    await captureFriction({ text: "plain" })

    expect(await texts({ search: "%" })).toEqual(["100% flaky"])
    expect(await texts({ search: "_" })).toEqual(["snake_case"])
  })

  it("ignores a blank search", async () => {
    await captureFriction({ text: "a" })

    expect(await texts({ search: "   " })).toEqual(["a"])
  })
})

describe("listFrictions combined filters", () => {
  it("applies every filter together", async () => {
    const p = await createProject({ name: "P" })
    await captureFriction({
      text: "match build",
      impact: "high",
      projectId: p.id,
    })
    await captureFriction({ text: "low build", projectId: p.id })
    await captureFriction({ text: "other build", impact: "high" })
    await captureFriction({
      text: "match lint",
      impact: "high",
      projectId: p.id,
    })
    const r = await captureFriction({
      text: "resolved build",
      impact: "high",
      projectId: p.id,
    })
    await resolveFriction(r.id)

    expect(
      await texts({ projectId: p.id, impact: "high", search: "build" })
    ).toEqual(["match build"])
    expect(
      await texts({
        projectId: p.id,
        impact: "high",
        search: "build",
        status: "all",
      })
    ).toEqual(["match build", "resolved build"])
  })
})
