import { expect, test, type Page } from "@playwright/test"

import { signInAsOwner } from "./session"

async function createProject(page: Page, name: string) {
  const select = page.getByLabel("Projet", { exact: true })
  await select.selectOption({ label: "+ Nouveau projet" })
  await page.getByLabel("Nom du projet").fill(name)
  await page.getByRole("button", { name: "Créer" }).click()
  await expect(select.locator("option:checked")).toHaveText(name)
}

async function capture(page: Page, text: string) {
  await page.getByLabel("Nouvelle friction").fill(text)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("status")).toHaveText("Friction enregistrée")
}

test("the Projects page lists names and Friction counts, reached from the header", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const project = `Liste ${Date.now()}`
  await createProject(page, project)
  await capture(page, `Un ${Date.now()}`)
  await capture(page, `Deux ${Date.now()}`)

  await page.getByRole("link", { name: "Projets", exact: true }).click()
  await expect(page).toHaveURL(/\/projects$/)
  const row = page.getByRole("listitem").filter({ hasText: project })
  await expect(row).toContainText("2 frictions")
})

test("a Project can be renamed, and a duplicate name is refused", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const stamp = Date.now()
  const first = `Renom A ${stamp}`
  const second = `Renom B ${stamp}`
  await createProject(page, first)
  await createProject(page, second)

  await page.goto("/projects")
  const row = page.getByRole("listitem").filter({ hasText: first })
  await row.getByRole("button", { name: "Renommer" }).click()
  await page.getByLabel("Nom du projet").fill(` ${second.toUpperCase()} `)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("listitem").getByRole("alert")).toHaveText(
    "Ce projet existe déjà."
  )

  const renamed = `Renommé ${stamp}`
  await page.getByLabel("Nom du projet").fill(renamed)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(
    page.getByRole("button", { name: "Renommer" }).first()
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole("listitem").filter({ hasText: renamed })
  ).toHaveCount(1)
  await expect(page.getByText(first, { exact: true })).toHaveCount(0)
})

test("deleting a Project keeps its Frictions, now without a Project, and forgets it as last used", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  await page.goto("/")

  const project = `Suppr ${Date.now()}`
  const text = `Friction orpheline ${Date.now()}`
  await createProject(page, project)
  await capture(page, text)
  await page.reload()
  const select = page.getByLabel("Projet", { exact: true })
  await expect(select.locator("option:checked")).toHaveText(project)

  await page.goto("/projects")
  const row = page.getByRole("listitem").filter({ hasText: project })
  await row.getByRole("button", { name: "Supprimer" }).click()
  await expect(row).toContainText(
    "1 friction restera dans le journal, sans projet."
  )
  await row.getByRole("button", { name: "Supprimer" }).click()
  await expect(page.getByText(project)).toHaveCount(0)

  await page.goto("/")
  await expect(select.locator("option:checked")).toHaveText("Aucun projet")
  const item = page.getByRole("listitem").filter({ hasText: text })
  await expect(item).toBeVisible()
  await expect(item).not.toContainText(project)
})
