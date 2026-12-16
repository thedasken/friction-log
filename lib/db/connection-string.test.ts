import { describe, expect, it } from "vitest"

import { withExplicitSsl } from "@/lib/db/connection-string"

describe("withExplicitSsl", () => {
  it.each(["prefer", "require", "verify-ca"])("rewrites sslmode=%s", (mode) => {
    const url = withExplicitSsl(`postgresql://u:p@host/db?sslmode=${mode}`)

    expect(new URL(url).searchParams.get("sslmode")).toBe("verify-full")
  })

  it("keeps other modes and parameters", () => {
    expect(withExplicitSsl("postgresql://u:p@host/db?sslmode=disable")).toBe(
      "postgresql://u:p@host/db?sslmode=disable"
    )
    expect(
      withExplicitSsl("postgresql://u:p@host/db?sslmode=require&x=1")
    ).toContain("x=1")
  })

  it("leaves a URL without sslmode alone", () => {
    expect(withExplicitSsl("postgresql://u:p@host/db")).toBe(
      "postgresql://u:p@host/db"
    )
  })
})
