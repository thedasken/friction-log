# Friction Log

Application personnelle (un seul utilisateur) pour noter ses Frictions de développeur en moins de cinq secondes, puis les exporter vers un LLM pour analyse. Vocabulaire : voir [`GLOSSARY.md`](GLOSSARY.md). Spécification : issue #3.

Stack : Next.js 16 (App Router), shadcn/ui sur Base UI, Tailwind 4, Neon Postgres + Neon Auth (Managed Better Auth).

## Mise en route

1. `pnpm install`
2. Lier le projet Neon et récupérer les variables (voir [`.env.example`](.env.example)) :
   ```bash
   neon link --org-id org-nameless-shape-14103787 --project-id ancient-mud-19778611
   neon env pull
   ```
3. Ajouter `NEON_AUTH_COOKIE_SECRET` à `.env.local` : `openssl rand -base64 32`.
4. Configurer l'authentification GitHub avec le wizard :
   ```bash
   scripts/setup-auth.sh
   ```
   Il crée l'OAuth App GitHub, la branche sur Neon Auth, retire Google et email/mot de passe, écrit `ALLOWED_EMAIL` dans `.env.local`, puis vérifie la connexion et mesure la durée de session. Il cible la branche `NEON_BRANCH` de `.env.local`.
5. `pnpm db:migrate` applique les migrations SQL de `migrations/` (connexion non poolée).
6. `pnpm dev`

## Scripts

| Commande            | Rôle                                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`          | Serveur de développement                                                                                                           |
| `pnpm test`         | Tests Vitest (Seam 1) sur une branche Neon éphémère, créée, migrée puis supprimée (expire après 1 h)                               |
| `pnpm e2e`          | Tests Playwright (Seam 2) : branche Neon éphémère + serveur `next dev` sur le port 3100, session propriétaire forgée (sans GitHub) |
| `pnpm db:migrate`   | Applique les migrations en attente (`migrations/NNNN_nom.sql`, une transaction par fichier)                                        |
| `pnpm typecheck`    | Vérification TypeScript                                                                                                            |
| `pnpm lint`         | ESLint                                                                                                                             |
| `pnpm format:check` | Vérifie le formatage Prettier (`pnpm format` le corrige)                                                                           |

Un hook pre-commit (`simple-git-hooks` + `lint-staged`) formate et lint les fichiers indexés. La CI (`.github/workflows/ci.yml`) lance typecheck, lint, format:check et tests ; les tests y demandent le secret `NEON_API_KEY` et la variable `NEON_PROJECT_ID`.

Conventions de revue : [`CODING_STANDARDS.md`](CODING_STANDARDS.md). Pièges Neon : [`docs/agents/neon.md`](docs/agents/neon.md).

Avant le premier `pnpm e2e` : `pnpm exec playwright install chromium`. Le test se connecte en forgeant le cookie `session_data` signé avec `NEON_AUTH_COOKIE_SECRET` (`e2e/session.ts`), et le serveur de test n'accepte que `owner@e2e.friction-log.test` comme `ALLOWED_EMAIL`. Il ne tourne pas si un `next dev` est déjà actif dans le dépôt. En local, `pnpm e2e` lit `NEON_AUTH_BASE_URL` et `NEON_AUTH_COOKIE_SECRET` dans `.env.local` ; en CI, le workflow génère un secret jetable et une URL factice (aucun secret ni variable GitHub à ajouter pour les E2E).

`pnpm test` et `pnpm e2e` utilisent le CLI `neon` : être connecté (`neon auth`) ou définir `NEON_API_KEY` et `NEON_PROJECT_ID`.

## Authentification

- `proxy.ts` renvoie toute requête sans session vers `/auth/sign-in` (pages, Server Actions, route handlers).
- L'allowlist est vérifiée côté serveur dans `lib/auth/owner.ts` : `requireOwner()` pour les pages et Server Actions, `ownerOrErrorResponse()` pour les route handlers. Une identité dont l'email vérifié ne correspond pas à `ALLOWED_EMAIL` est déconnectée via `/auth/refuse`.
- La règle elle-même est `isAllowedIdentity` dans `lib/friction-log` (refuse tout le monde si `ALLOWED_EMAIL` est vide).
- `proxy.ts` ne vérifie que la présence d'une session : c'est la règle ESLint `friction-log/require-owner-guard` (`eslint-rules/`) qui impose le garde dans chaque Server Action et route handler.

## Points ouverts

Relevés lors de l'implémentation et de la revue du ticket #4.

- **Durée de session ~1 an glissante : non atteinte.** Neon Auth géré n'expose aucun réglage de durée de session (ni console, ni CLI, ni SDK ; `cookies.sessionDataTtl` ne règle que le cache du cookie). Durée mesurée le 2026-12-16 (étape 7 du wizard, branche `production`) : **7 jours** (`expiresAt` − `createdAt`), soit la valeur par défaut de Better Auth. Le caractère glissant (renouvellement de `expiresAt` à l'usage) n'est pas encore vérifié. Options : demander à Neon, ou accepter l'écart.
- **Le matcher de `proxy.ts` protège aussi le manifeste et les icônes PWA.** À ouvrir au ticket #14.
- **Les comptes refusés restent dans `neon_auth.user`.** Leur session est supprimée, mais pas la ligne utilisateur / compte.
- **`pnpm db:migrate` n'est branché sur aucun build ni déploiement.** À décider au ticket #15 (Vercel).
- **Déconnexion depuis le header**, pas encore depuis les réglages (story 5, ticket #12).
- **`ALLOWED_EMAIL`** doit aussi être défini dans Vercel (ticket #15), et l'URL de production ajoutée aux domaines de confiance Neon Auth (`neon neon-auth domain add`).
