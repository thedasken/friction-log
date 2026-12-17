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

  await page.getByRole("button", { name: "Effacer le projet" }).click()
  await expect(select.locator("option:checked")).toHaveText("Aucun projet")
  await page.reload()
  await expect(select.locator("option:checked")).toHaveText("Aucun projet")
})

test("a duplicate Project name is refused with a French message", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const project = `Doublon ${Date.now()}`
  const select = page.getByLabel("Projet", { exact: true })
  for (const name of [project, ` ${project.toUpperCase()} `]) {
    await select.selectOption({ label: "+ Nouveau projet" })
    await page.getByLabel("Nom du projet").fill(name)
    await page.getByRole("button", { name: "Créer" }).click()
    if (name === project) {
      await expect(select.locator("option:checked")).toHaveText(project)
    }
  }
  await expect(
    page.getByRole("dialog", { name: "Nouveau projet" }).getByRole("alert")
  ).toHaveText("Ce projet existe déjà.")
})

test("a remembered Project that no longer exists is ignored", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")
  await page.evaluate(() =>
    localStorage.setItem(
      "friction-log:last-project",
      "00000000-0000-4000-8000-000000000000"
    )
  )
  await page.reload()

  await expect(
    page.getByLabel("Projet", { exact: true }).locator("option:checked")
  ).toHaveText("Aucun projet")
})

test("the Project of a Friction can be changed from the feed", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const project = `Édition ${Date.now()}`
  const text = `Friction à éditer ${Date.now()}`
  await page.getByLabel("Nouvelle friction").fill(text)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("status")).toHaveText("Friction enregistrée")
  await page.reload()

  const item = page.getByRole("listitem").filter({ hasText: text })
  await item.getByRole("button", { name: "Modifier" }).click()
  await item
    .getByLabel("Projet de la friction")
    .selectOption({ label: "+ Nouveau projet" })
  await page.getByLabel("Nom du projet").fill(project)
  await page.getByRole("button", { name: "Créer" }).click()
  await item.getByRole("button", { name: "Valider" }).click()
  // Editing ends once the Server Action has returned.
  await expect(item.getByRole("button", { name: "Modifier" })).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole("listitem").filter({ hasText: text })
  ).toContainText(project)
})
