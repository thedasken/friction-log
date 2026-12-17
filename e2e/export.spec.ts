import { expect, test, type Page } from "@playwright/test"

import { signInAsOwner } from "./session"

async function capture(page: Page, text: string, highImpact: boolean) {
  const impact = page.getByRole("button", { name: "Impact élevé" })
  if ((await impact.getAttribute("aria-pressed")) !== String(highImpact)) {
    await impact.click()
  }
  await page.getByLabel("Nouvelle friction").fill(text)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("status")).toHaveText("Friction enregistrée")
}

test.beforeEach(async ({ context }) => {
  await signInAsOwner(context)
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
})

test("copies the prompt and the JSON of the current filters", async ({
  page,
}) => {
  const tag = `export${Date.now()}`
  await page.goto("/")
  await capture(page, `${tag} keep`, true)
  await capture(page, `${tag} other`, false)

  await page.goto(`/?q=${tag}&impact=high`)
  await page.getByRole("button", { name: "Copier l’export" }).click()
  await expect(page.getByText("Export copié")).toBeVisible()

  const text = await page.evaluate(() => navigator.clipboard.readText())
  const json = JSON.parse(text.slice(text.indexOf("{")))

  expect(text).toMatch(/recurring problems/i)
  expect(json.filters).toMatchObject({
    impact: "high",
    status: "open",
    search: tag,
  })
  expect(json.count).toBe(1)
  expect(json.frictions[0].text).toBe(`${tag} keep`)
  expect(json.exportedAt).toMatch(/[+-]\d\d:\d\d$/)
})

test("downloads the JSON as a file", async ({ page }) => {
  await page.goto("/")
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Télécharger le JSON" }).click()

  expect((await download).suggestedFilename()).toMatch(/\.json$/)
})
