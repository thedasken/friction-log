import { afterEach, describe, expect, it, vi } from "vitest"

import { isAllowedIdentity } from "@/lib/friction-log"

describe("isAllowedIdentity", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("accepts the owner's email", () => {
    vi.stubEnv("ALLOWED_EMAIL", "owner@example.com")

    expect(isAllowedIdentity("owner@example.com")).toBe(true)
  })

  it("ignores case and surrounding whitespace", () => {
    vi.stubEnv("ALLOWED_EMAIL", " Owner@Example.com ")

    expect(isAllowedIdentity("  OWNER@example.COM")).toBe(true)
  })

  it("rejects any other email", () => {
    vi.stubEnv("ALLOWED_EMAIL", "owner@example.com")

    expect(isAllowedIdentity("stranger@example.com")).toBe(false)
    expect(isAllowedIdentity("owner@example.com.evil.dev")).toBe(false)
  })

  it("rejects a missing email", () => {
    vi.stubEnv("ALLOWED_EMAIL", "owner@example.com")

    expect(isAllowedIdentity(null)).toBe(false)
    expect(isAllowedIdentity(undefined)).toBe(false)
    expect(isAllowedIdentity("")).toBe(false)
  })

  it("rejects everyone when ALLOWED_EMAIL is unset or blank", () => {
    vi.stubEnv("ALLOWED_EMAIL", undefined)
    expect(isAllowedIdentity("owner@example.com")).toBe(false)

    vi.stubEnv("ALLOWED_EMAIL", "   ")
    expect(isAllowedIdentity("")).toBe(false)
    expect(isAllowedIdentity("   ")).toBe(false)
  })
})
