import { beforeEach, expect, it } from "vitest"

import {
  buildExport,
  EmptyExportPromptError,
  getExportPrompt,
  setExportPrompt,
} from "@/lib/friction-log"
import { resetDatabase } from "@/test/reset-db"

beforeEach(resetDatabase)

it("uses the default analysis prompt when no custom prompt is set", async () => {
  const prompt = await getExportPrompt()

  expect(prompt).toMatch(/group the frictions into recurring problems/i)
  expect(prompt).toMatch(/propose concrete solutions/i)
  expect((await buildExport()).prompt).toBe(prompt)
})

it("uses the saved custom analysis prompt in the next Export", async () => {
  const custom = "Prioritize CI Frictions.\nSuggest one fix for each."
  await setExportPrompt(custom)

  expect(await getExportPrompt()).toBe(custom)
  const { prompt, json, text } = await buildExport()
  expect(prompt).toBe(custom)
  expect(text).toBe(`${custom}\n\n${json}`)
})

it("rejects a blank custom prompt without replacing the saved prompt", async () => {
  await setExportPrompt("Find recurring CI Frictions.")

  await expect(setExportPrompt("  \n")).rejects.toBeInstanceOf(
    EmptyExportPromptError
  )
  expect(await getExportPrompt()).toBe("Find recurring CI Frictions.")
})

it("restores the default analysis prompt for future Exports on reset", async () => {
  const defaultPrompt = await getExportPrompt()
  await setExportPrompt("Find recurring CI Frictions.")
  await setExportPrompt(null)

  expect(await getExportPrompt()).toBe(defaultPrompt)
  const { prompt, json, text } = await buildExport()
  expect(prompt).toBe(defaultPrompt)
  expect(text).toBe(`${defaultPrompt}\n\n${json}`)
})
