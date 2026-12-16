import { expect, test } from "@playwright/test"

import { signInAsOwner } from "./session"

test("the owner captures a Friction and sees it at the top of the feed", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const composer = page.getByLabel("Nouvelle friction")
  const first = `Première friction ${Date.now()}`
  const second = `Seconde friction ${Date.now()}`

  for (const text of [first, second]) {
    await composer.fill(text)
    await page.getByRole("button", { name: "Enregistrer" }).click()
    await expect(page.getByRole("status")).toHaveText("Friction enregistrée")
  }

  // Reload so the feed is read back from the database, not from client state.
  await page.reload()
  const items = page.getByRole("main").getByRole("listitem")
  await expect(items.first()).toContainText(second)
  await expect(items.nth(1)).toContainText(first)
})
