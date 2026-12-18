/**
 * Friction Log server module: the domain operations behind the app.
 * Server Actions, Route Handlers and Server Components stay thin and call in here.
 */

function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase()
}

/**
 * Single-owner allowlist: true only for the identity whose email matches
 * `ALLOWED_EMAIL` (case-insensitive, trimmed). Rejects everyone when the
 * variable is unset, so a misconfigured deploy fails closed.
 */
export function isAllowedIdentity(email: string | null | undefined): boolean {
  const allowed = normalizeEmail(process.env.ALLOWED_EMAIL)
  return allowed !== "" && normalizeEmail(email) === allowed
}

export {
  DuplicateProjectNameError,
  EmptyExportPromptError,
  EmptyFrictionTextError,
  EmptyProjectNameError,
  FrictionNotFoundError,
  ProjectNotFoundError,
} from "./errors"
export {
  createProject,
  deleteProject,
  listProjects,
  renameProject,
} from "./projects"
export type { Project, ProjectSummary } from "./projects"
export { buildExport } from "./export"
export type { FrictionExport } from "./export"
export { getExportPrompt, setExportPrompt } from "./settings"
export {
  captureFriction,
  deleteFriction,
  editFriction,
  listFrictions,
  reopenFriction,
  resolveFriction,
} from "./frictions"
export type {
  Friction,
  FrictionFilters,
  FrictionStatus,
  Impact,
} from "./frictions"
