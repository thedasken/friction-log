# Coding standards

Read during review. Mechanical rules live in tooling (Prettier, ESLint incl.
`friction-log/require-owner-guard`, `tsc`); these are the judgement calls.

## Security

- **Proven identity only.** Authorization decisions rest on what the identity
  provider proves (verified email, expected provider), never on a value the
  user merely declared. Example: `checkOwner` requires `emailVerified` before
  comparing against `ALLOWED_EMAIL`.
- **Fail closed.** Missing configuration (empty `ALLOWED_EMAIL`, unset secret)
  denies access instead of opening it.
- **Guard before work.** The owner guard is the first awaited call of a Server
  Action or Route Handler, before any read, write or side effect.

## Architecture

- **Thin entry points.** Server Actions, Route Handlers and Server Components
  call the Friction Log server module (`lib/friction-log`); domain rules,
  validation and SQL live there, not in `app/`.
- **Typed domain errors.** The module throws typed domain errors; the UI maps
  them to French messages. No French strings in `lib/friction-log`.

## Language

- **Glossary terms.** Code, tests and UI copy use the terms in `GLOSSARY.md`
  and steer clear of the synonyms it lists under _Avoid_.
- **French UI, English code.** User-facing text is French; identifiers,
  comments and commit messages are English.

## Tests

- **Two seams.** Seam 1 is the exports of `lib/friction-log`, tested with
  Vitest against the ephemeral Neon branch. Seam 2 is the running app,
  driven through the UI by Playwright (`e2e/`). Each ticket names the seam
  its tests use; a test at any other boundary needs the user's agreement.
- **Through the public interface.** Seam 1 tests call `lib/friction-log`
  exports against the ephemeral Neon branch: no database mocks, no assertions
  on SQL shape or internal helpers.
- **Schema-only behaviour gets a helper.** A rule only the schema enforces
  (foreign-key actions such as `ON DELETE SET NULL`, constraints with no
  public operation to reach them) is tested with a named helper in `test/`
  next to `resetDatabase()`, never with inline SQL in a test file.
- **Reset through the helper.** Seam 1 tests reset the database with
  `resetDatabase()` from `test/reset-db.ts` (add new tables there), not with
  their own SQL.
- **Seam 2 signs in through `e2e/session.ts`.** Playwright specs authenticate
  with the forged owner session, never through a bypass added to `app/` or
  `lib/`.
- **Seam 2 isolates its data.** Each run has its own Neon branch; a spec adds
  its own isolation (unique text, a reset) as soon as it can collide with
  another spec's data.
- **Seam 2 asserts on persisted state.** Reload before asserting what a
  capture produced, so the check reads the database and not client state.
  Wait for the action to finish first (the button or form returns to its idle
  state), or the reload races the Server Action and loses the write.
- **Seam 2 scopes `alert` locators.** Next injects its own
  `role="alert"` route announcer, so `getByRole("alert")` matches two
  elements; query inside the dialog or form that owns the message.
