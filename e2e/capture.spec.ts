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

test("the last Project is pre-filled, and a new Project made in the modal gets selected", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const project = `Projet ${Date.now()}`
  const composer = page.getByLabel("Nouvelle friction")
  const select = page.getByLabel("Projet", { exact: true })

  await select.selectOption({ label: "+ Nouveau projet" })
  await page.getByLabel("Nom du projet").fill(project)
  await page.getByRole("button", { name: "Créer" }).click()
  await expect(select.locator("option:checked")).toHaveText(project)

  const text = `Friction projet ${Date.now()}`
  await composer.fill(text)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("status")).toHaveText("Friction enregistrée")

  // Reload: the Project is read back from the database and pre-filled from local storage.
  await page.reload()
  await expect(select.locator("option:checked")).toHaveText(project)
  await expect(
    page.getByRole("listitem").filter({ hasText: text })
  ).toContainText(project)

  await select.selectOption({ label: "Aucun projet" })
  await page.reload()
  await expect(select.locator("option:checked")).toHaveText("Aucun projet")
})
