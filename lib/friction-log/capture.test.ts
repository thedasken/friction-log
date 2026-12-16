import pg from "pg"
import { beforeEach, describe, expect, it } from "vitest"

import {
  captureFriction,
  EmptyFrictionTextError,
  listFrictions,
} from "@/lib/friction-log"

beforeEach(async () => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    await client.query("delete from friction")
  } finally {
    await client.end()
  }
})

describe("captureFriction", () => {
  it("defaults to Low impact, no Project, open, with an automatic creation time", async () => {
    const before = Date.now()
    const friction = await captureFriction({ text: "CI is slow" })

    expect(friction).toMatchObject({
      text: "CI is slow",
      impact: "low",
      projectId: null,
      resolvedAt: null,
    })
    expect(friction.createdAt.getTime()).toBeGreaterThanOrEqual(before - 5_000)
    expect(friction.createdAt.getTime()).toBeLessThanOrEqual(Date.now() + 5_000)
  })

  it("trims the text", async () => {
    const friction = await captureFriction({ text: "  flaky test \n" })

    expect(friction.text).toBe("flaky test")
  })

  it.each(["", "   ", "\n\t "])("rejects empty text %j", async (text) => {
    await expect(captureFriction({ text })).rejects.toBeInstanceOf(
      EmptyFrictionTextError
    )
    expect(await listFrictions()).toEqual([])
  })
})

describe("listFrictions", () => {
  it("is empty when nothing was captured", async () => {
    expect(await listFrictions()).toEqual([])
  })

  it("lists open Frictions newest first", async () => {
    await captureFriction({ text: "first" })
    await captureFriction({ text: "second" })
    await captureFriction({ text: "third" })

    const texts = (await listFrictions()).map((f) => f.text)

    expect(texts).toEqual(["third", "second", "first"])
  })
})
