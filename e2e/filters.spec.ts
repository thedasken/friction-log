import { expect, test, type Page } from "@playwright/test"

import { signInAsOwner } from "./session"

type Seed = { tag: string; project: string }

async function capture(page: Page, text: string, highImpact: boolean) {
  const impact = page.getByRole("button", { name: "Impact élevé" })
  if ((await impact.getAttribute("aria-pressed")) !== String(highImpact)) {
    await impact.click()
  }
  await page.getByLabel("Nouvelle friction").fill(text)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("status")).toHaveText("Friction enregistrée")
}

/**
 * Seeds four Frictions sharing a unique tag (so other specs' data never
 * matches): alpha (high, Project), beta (low, Project), gamma (high, no
 * Project), delta (low, no Project, resolved). Lands on the feed searched by
 * the tag, freshly reloaded from the database.
 */
async function seed(page: Page): Promise<Seed> {
  const tag = `filtre${Date.now()}`
  const project = `Projet ${tag}`
  await page.goto("/")

  await capture(page, `${tag} gamma`, true)
  await capture(page, `${tag} delta`, false)

  const select = page.getByLabel("Projet", { exact: true })
  await select.selectOption({ label: "+ Nouveau projet" })
  await page.getByLabel("Nom du projet").fill(project)
  await page.getByRole("button", { name: "Créer" }).click()
  await expect(select.locator("option:checked")).toHaveText(project)
  await capture(page, `${tag} alpha`, true)
  await capture(page, `${tag} beta`, false)

  await page.reload()
  const delta = page.getByRole("listitem").filter({ hasText: `${tag} delta` })
  await delta.getByRole("button", { name: "Résolue" }).click()
  await expect(delta).toHaveCount(0)

  await page.goto(`/?q=${tag}`)
  return { tag, project }
}

function item(page: Page, text: string) {
  return page.getByRole("main").getByRole("listitem").filter({ hasText: text })
}

async function expectFeed(page: Page, tag: string, names: string[]) {
  const items = page.getByRole("main").getByRole("listitem")
  await expect(items).toHaveCount(names.length)
  for (const name of names) {
    await expect(item(page, `${tag} ${name}`)).toHaveCount(1)
  }
}

test("the Project chips narrow the feed, including « Aucun projet »", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag, project } = await seed(page)
  const chips = page.getByRole("group", { name: "Filtrer par projet" })

  await expectFeed(page, tag, ["alpha", "beta", "gamma"])

  await chips.getByRole("link", { name: project }).click()
  await expect(page).toHaveURL(/project=/)
  await expectFeed(page, tag, ["alpha", "beta"])

  await chips.getByRole("link", { name: "Aucun projet" }).click()
  await expect(page).toHaveURL(/project=none/)
  await expectFeed(page, tag, ["gamma"])

  await chips.getByRole("link", { name: "Tous les projets" }).click()
  await expect(page).not.toHaveURL(/project=/)
  await expectFeed(page, tag, ["alpha", "beta", "gamma"])
})

test("the Impact chips narrow the feed", async ({ page, context }) => {
  await signInAsOwner(context)
  const { tag } = await seed(page)
  const chips = page.getByRole("group", { name: "Filtrer par impact" })

  await chips.getByRole("link", { name: "Impact élevé" }).click()
  await expect(page).toHaveURL(/impact=high/)
  await expectFeed(page, tag, ["alpha", "gamma"])

  await chips.getByRole("link", { name: "Impact faible" }).click()
  await expect(page).toHaveURL(/impact=low/)
  await expectFeed(page, tag, ["beta"])

  await chips.getByRole("link", { name: "Tous les impacts" }).click()
  await expectFeed(page, tag, ["alpha", "beta", "gamma"])
})

test("the Status chips show open by default, then resolved, then all", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag } = await seed(page)
  const chips = page.getByRole("group", { name: "Filtrer par statut" })

  await expect(chips.getByRole("link", { name: "Ouvertes" })).toHaveAttribute(
    "aria-current",
    "true"
  )
  await expectFeed(page, tag, ["alpha", "beta", "gamma"])

  await chips.getByRole("link", { name: "Résolues" }).click()
  await expect(page).toHaveURL(/status=resolved/)
  await expectFeed(page, tag, ["delta"])
  await expect(item(page, `${tag} delta`)).toContainText("Résolue")

  await chips.getByRole("link", { name: "Toutes" }).click()
  await expect(page).toHaveURL(/status=all/)
  await expectFeed(page, tag, ["alpha", "beta", "gamma", "delta"])

  await chips.getByRole("link", { name: "Ouvertes" }).click()
  await expect(page).not.toHaveURL(/status=/)
  await expectFeed(page, tag, ["alpha", "beta", "gamma"])
})

test("the text search narrows the feed and keeps the other filters", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag } = await seed(page)

  await page.getByLabel("Rechercher une friction").fill(`${tag} BETA`)
  await page.getByRole("button", { name: "Rechercher" }).click()
  await expect(page).toHaveURL(/q=/)
  await expectFeed(page, tag, ["beta"])

  await page.goto(`/?q=${tag}`)
  await page
    .getByRole("group", { name: "Filtrer par impact" })
    .getByRole("link", { name: "Impact élevé" })
    .click()
  await expect(page).toHaveURL(/impact=high/)
  await expectFeed(page, tag, ["alpha", "gamma"])

  // Submitting a new search keeps the Impact filter.
  await page.getByLabel("Rechercher une friction").fill(`${tag} gamma`)
  await page.getByRole("button", { name: "Rechercher" }).click()
  await expect(page).toHaveURL(/impact=high/)
  await expectFeed(page, tag, ["gamma"])
})

test("filters combine and survive a reload through the URL", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag, project } = await seed(page)

  await page
    .getByRole("group", { name: "Filtrer par projet" })
    .getByRole("link", { name: project })
    .click()
  await expect(page).toHaveURL(/project=/)
  await page
    .getByRole("group", { name: "Filtrer par impact" })
    .getByRole("link", { name: "Impact élevé" })
    .click()
  await expect(page).toHaveURL(/impact=high/)
  await page
    .getByRole("group", { name: "Filtrer par statut" })
    .getByRole("link", { name: "Toutes" })
    .click()
  await expect(page).toHaveURL(/status=all/)
  await expectFeed(page, tag, ["alpha"])

  const url = page.url()
  await page.reload()
  expect(page.url()).toBe(url)
  await expectFeed(page, tag, ["alpha"])
  for (const [group, name] of [
    ["Filtrer par projet", project],
    ["Filtrer par impact", "Impact élevé"],
    ["Filtrer par statut", "Toutes"],
  ]) {
    await expect(
      page.getByRole("group", { name: group }).getByRole("link", { name })
    ).toHaveAttribute("aria-current", "true")
  }
})

test("an empty result offers a link that resets the filters", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag } = await seed(page)

  await page.getByLabel("Rechercher une friction").fill(`${tag} introuvable`)
  await page.getByRole("button", { name: "Rechercher" }).click()
  await expect(
    page.getByText("Aucune friction ne correspond à ces filtres.")
  ).toBeVisible()

  await page.getByRole("link", { name: "Réinitialiser les filtres" }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByLabel("Rechercher une friction")).toHaveValue("")
  await expect(
    page.getByText("Aucune friction ne correspond à ces filtres.")
  ).toHaveCount(0)
  await expect(
    page.getByRole("group", { name: "Filtrer par statut" }).getByRole("link", {
      name: "Ouvertes",
    })
  ).toHaveAttribute("aria-current", "true")
})

test("a bookmark to a deleted Project is ignored", async ({
  page,
  context,
}) => {
  await signInAsOwner(context)
  const { tag } = await seed(page)

  await page.goto(
    `/?project=00000000-0000-4000-8000-000000000000&q=${encodeURIComponent(tag)}`
  )
  await expectFeed(page, tag, ["alpha", "beta", "gamma"])
  await expect(
    page
      .getByRole("group", { name: "Filtrer par projet" })
      .getByRole("link", { name: "Tous les projets" })
  ).toHaveAttribute("aria-current", "true")
})
