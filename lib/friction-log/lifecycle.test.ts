import { beforeEach, describe, expect, it } from "vitest"

import {
  captureFriction,
  deleteFriction,
  editFriction,
  EmptyFrictionTextError,
  FrictionNotFoundError,
  listFrictions,
  reopenFriction,
  resolveFriction,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000"

beforeEach(resetDatabase)

describe("captureFriction impact", () => {
  it("records High impact when given", async () => {
    const friction = await captureFriction({ text: "blocked", impact: "high" })

    expect(friction.impact).toBe("high")
  })
})

describe("resolveFriction", () => {
  it("records the resolution date and hides the Friction from the list", async () => {
    const { id } = await captureFriction({ text: "fixed it" })
    const before = Date.now()

    const resolved = await resolveFriction(id)

    expect(resolved.resolvedAt).toBeInstanceOf(Date)
    expect(resolved.resolvedAt!.getTime()).toBeGreaterThanOrEqual(
      before - 5_000
    )
    expect(await listFrictions()).toEqual([])
  })

  it("rejects an unknown id", async () => {
    await expect(resolveFriction(UNKNOWN_ID)).rejects.toBeInstanceOf(
      FrictionNotFoundError
    )
  })

  it("rejects a malformed id", async () => {
    await expect(resolveFriction("nope")).rejects.toBeInstanceOf(
      FrictionNotFoundError
    )
  })
})

describe("reopenFriction", () => {
  it("clears the resolution date and brings the Friction back to the list", async () => {
    const { id } = await captureFriction({ text: "came back" })
    await resolveFriction(id)

    const reopened = await reopenFriction(id)

    expect(reopened.resolvedAt).toBeNull()
    expect((await listFrictions()).map((f) => f.id)).toEqual([id])
  })

  it("rejects an unknown id", async () => {
    await expect(reopenFriction(UNKNOWN_ID)).rejects.toBeInstanceOf(
      FrictionNotFoundError
    )
  })
})

describe("editFriction", () => {
  it("changes the text (trimmed) and bumps the update time", async () => {
    const { id, updatedAt } = await captureFriction({ text: "typo" })

    const edited = await editFriction(id, { text: "  fixed typo " })

    expect(edited.text).toBe("fixed typo")
    expect(edited.impact).toBe("low")
    expect(edited.updatedAt.getTime()).toBeGreaterThan(updatedAt.getTime())
  })

  it("changes the Impact and leaves the text alone", async () => {
    const { id } = await captureFriction({ text: "worse than thought" })

    const edited = await editFriction(id, { impact: "high" })

    expect(edited).toMatchObject({ text: "worse than thought", impact: "high" })
  })

  it.each(["", "   "])(
    "rejects empty text %j and keeps the old one",
    async (text) => {
      const { id } = await captureFriction({ text: "keep me" })

      await expect(editFriction(id, { text })).rejects.toBeInstanceOf(
        EmptyFrictionTextError
      )
      expect((await listFrictions())[0].text).toBe("keep me")
    }
  )

  it("rejects an unknown id", async () => {
    await expect(
      editFriction(UNKNOWN_ID, { text: "x" })
    ).rejects.toBeInstanceOf(FrictionNotFoundError)
  })
})

describe("deleteFriction", () => {
  it("removes the Friction", async () => {
    const { id } = await captureFriction({ text: "gone" })
    await captureFriction({ text: "stays" })

    await deleteFriction(id)

    expect((await listFrictions()).map((f) => f.text)).toEqual(["stays"])
  })

  it("rejects an unknown id", async () => {
    await expect(deleteFriction(UNKNOWN_ID)).rejects.toBeInstanceOf(
      FrictionNotFoundError
    )
  })
})
