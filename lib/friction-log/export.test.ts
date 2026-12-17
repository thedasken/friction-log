import { beforeEach, describe, expect, it } from "vitest"

import {
  buildExport,
  captureFriction,
  createProject,
  resolveFriction,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

beforeEach(resetDatabase)

const parse = async (...args: Parameters<typeof buildExport>) => {
  const result = await buildExport(...args)
  return { ...result, data: JSON.parse(result.json) }
}

describe("buildExport shape", () => {
  it("follows the JSON contract", async () => {
    const project = await createProject({ name: "Checkout" })
    await captureFriction({
      text: "slow page",
      impact: "high",
      projectId: project.id,
    })

    const { data } = await parse({}, { timeZone: "UTC" })

    expect(Object.keys(data)).toEqual([
      "exportedAt",
      "filters",
      "count",
      "frictions",
    ])
    expect(data.count).toBe(1)
    expect(data.filters).toEqual({
      projectId: null,
      impact: null,
      status: "all",
      search: null,
    })
    expect(data.frictions).toHaveLength(1)
    expect(data.frictions[0]).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      text: "slow page",
      project: "Checkout",
      impact: "high",
      status: "open",
      createdAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+\+00:00$/),
      resolvedAt: null,
    })
  })

  it("puts the prompt before the JSON in text", async () => {
    await captureFriction({ text: "x" })
    const { prompt, json, text } = await buildExport()

    expect(prompt).toMatch(/recurring problems/i)
    expect(prompt).toMatch(/solutions/i)
    expect(text).toBe(`${prompt}\n\n${json}`)
  })

  it("exports an empty list when nothing matches", async () => {
    const { data } = await parse()
    expect(data.count).toBe(0)
    expect(data.frictions).toEqual([])
  })
})

describe("buildExport filters", () => {
  it("includes Resolved Frictions by default, with their resolution date", async () => {
    await captureFriction({ text: "open one" })
    const { id } = await captureFriction({ text: "done one" })
    await resolveFriction(id)

    const { data } = await parse()
    const byText = Object.fromEntries(
      data.frictions.map((f: { text: string }) => [f.text, f])
    )

    expect(data.count).toBe(2)
    expect(byText["open one"].status).toBe("open")
    expect(byText["done one"].status).toBe("resolved")
    expect(byText["done one"].resolvedAt).toMatch(/^\d{4}-/)
  })

  it("applies the given filters and echoes them", async () => {
    const a = await createProject({ name: "A" })
    await captureFriction({ text: "keep me", impact: "high", projectId: a.id })
    await captureFriction({ text: "wrong impact", projectId: a.id })
    await captureFriction({ text: "keep me too", impact: "high" })
    const { id } = await captureFriction({
      text: "keep resolved",
      impact: "high",
      projectId: a.id,
    })
    await resolveFriction(id)

    const { data } = await parse({
      projectId: a.id,
      impact: "high",
      status: "open",
      search: "keep",
    })

    expect(data.filters).toEqual({
      projectId: a.id,
      impact: "high",
      status: "open",
      search: "keep",
    })
    expect(data.frictions.map((f: { text: string }) => f.text)).toEqual([
      "keep me",
    ])
  })

  it("exports Resolved Frictions only when asked", async () => {
    await captureFriction({ text: "open one" })
    const { id } = await captureFriction({ text: "done one" })
    await resolveFriction(id)

    const { data } = await parse({ status: "resolved" })
    expect(data.frictions.map((f: { text: string }) => f.text)).toEqual([
      "done one",
    ])
  })

  it("exports a Friction with no Project as null", async () => {
    await captureFriction({ text: "orphan" })
    const { data } = await parse({ projectId: "none" })
    expect(data.frictions[0].project).toBeNull()
  })
})

describe("buildExport timezone", () => {
  it("stamps dates with the client's offset, same instant", async () => {
    const { id } = await captureFriction({ text: "tz" })
    await resolveFriction(id)
    const now = new Date("2026-01-15T10:00:00Z")

    const { data } = await parse({}, { timeZone: "Asia/Kolkata", now })
    const [friction] = data.frictions

    expect(data.exportedAt).toBe("2026-01-15T15:30:00.000+05:30")
    expect(friction.createdAt).toMatch(/\+05:30$/)
    expect(friction.resolvedAt).toMatch(/\+05:30$/)
    expect(
      Math.abs(new Date(friction.createdAt).getTime() - Date.now())
    ).toBeLessThan(60_000)
  })

  it("follows daylight saving per date", async () => {
    const winter = await parse(
      {},
      { timeZone: "Europe/Paris", now: new Date("2026-01-15T10:00:00Z") }
    )
    const summer = await parse(
      {},
      { timeZone: "Europe/Paris", now: new Date("2026-07-15T10:00:00Z") }
    )

    expect(winter.data.exportedAt).toBe("2026-01-15T11:00:00.000+01:00")
    expect(summer.data.exportedAt).toBe("2026-07-15T12:00:00.000+02:00")
  })

  it("falls back to UTC for an unknown timezone", async () => {
    const now = new Date("2026-01-15T10:00:00Z")
    const { data } = await parse({}, { timeZone: "Not/AZone", now })
    expect(data.exportedAt).toBe("2026-01-15T10:00:00.000+00:00")
  })
})
