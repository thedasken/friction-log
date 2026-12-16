import { RuleTester } from "eslint"
import tseslint from "typescript-eslint"
import { describe, it } from "vitest"

import rule from "./require-owner-guard.mjs"

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const ruleTester = new RuleTester({
  languageOptions: { parser: tseslint.parser },
})

const actions = {
  guard: "requireOwner",
  scope: "use-server",
  exempt: ["signOut"],
}
const routes = { guard: "ownerOrErrorResponse", scope: "exports" }

ruleTester.run("require-owner-guard (Server Actions)", rule, {
  valid: [
    {
      code: `"use server"
export async function capture() { await requireOwner(); return 1 }`,
      options: [actions],
    },
    {
      code: `"use server"
export const capture = async () => { const owner = await requireOwner() }`,
      options: [actions],
    },
    {
      code: `"use server"
export async function signOut() { await auth.signOut() }`,
      options: [actions],
    },
    {
      code: `export async function helper() { return 1 }`,
      options: [actions],
    },
    {
      code: `export default function Page() {
  async function save() { "use server"; await requireOwner() }
  return save
}`,
      options: [actions],
    },
  ],
  invalid: [
    {
      code: `"use server"
export async function capture() { return 1 }`,
      options: [actions],
      errors: [
        {
          messageId: "missingGuard",
          data: { name: "capture", guard: "requireOwner" },
        },
      ],
    },
    {
      code: `"use server"
export const capture = async () => 1`,
      options: [actions],
      errors: [{ messageId: "missingGuard" }],
    },
    {
      code: `export default function Page() {
  async function save() { "use server"; return 1 }
  return save
}`,
      options: [actions],
      errors: [
        {
          messageId: "missingGuard",
          data: { name: "save", guard: "requireOwner" },
        },
      ],
    },
    {
      code: `"use server"
export { capture } from "./capture"`,
      options: [actions],
      errors: [{ messageId: "unverifiable" }],
    },
  ],
})

ruleTester.run("require-owner-guard (Route Handlers)", rule, {
  valid: [
    {
      code: `export async function GET() {
  const owner = await ownerOrErrorResponse()
  if (owner instanceof Response) return owner
  return Response.json({})
}`,
      options: [routes],
    },
    {
      code: `export const dynamic = "force-dynamic"`,
      options: [routes],
    },
  ],
  invalid: [
    {
      code: `export async function GET() { return Response.json({}) }`,
      options: [routes],
      errors: [
        {
          messageId: "missingGuard",
          data: { name: "GET", guard: "ownerOrErrorResponse" },
        },
      ],
    },
    {
      code: `export const { GET, POST } = handler()`,
      options: [routes],
      errors: [{ messageId: "unverifiable" }],
    },
  ],
})
