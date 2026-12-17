import { pool } from "./db"
import {
  EmptyFrictionTextError,
  FrictionNotFoundError,
  ProjectNotFoundError,
} from "./errors"

export type Impact = "high" | "low"

export type Friction = {
  id: string
  text: string
  impact: Impact
  projectId: string | null
  createdAt: Date
  updatedAt: Date
  resolvedAt: Date | null
}

type FrictionRow = {
  id: string
  text: string
  impact: Impact
  project_id: string | null
  created_at: Date
  updated_at: Date
  resolved_at: Date | null
}

const COLUMNS =
  "id, text, impact, project_id, created_at, updated_at, resolved_at"

function toFriction(row: FrictionRow): Friction {
  return {
    id: row.id,
    text: row.text,
    impact: row.impact,
    projectId: row.project_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
  }
}

const FOREIGN_KEY_VIOLATION = "23503"

/** A foreign-key violation means the Project no longer exists. */
function mapForeignKeyViolation(error: unknown, projectId?: string | null) {
  if (
    (error as { code?: string }).code === FOREIGN_KEY_VIOLATION &&
    projectId
  ) {
    return new ProjectNotFoundError(projectId)
  }
  return error
}

/** Records a new open Friction; Low impact and no Project unless given. */
export async function captureFriction(input: {
  text: string
  impact?: Impact
  projectId?: string | null
}): Promise<Friction> {
  const text = input.text.trim()
  if (text === "") throw new EmptyFrictionTextError()
  try {
    const { rows } = await pool().query<FrictionRow>(
      `insert into friction (text, impact, project_id)
       values ($1, $2, $3)
       returning ${COLUMNS}`,
      [text, input.impact ?? "low", input.projectId ?? null]
    )
    return toFriction(rows[0])
  } catch (error) {
    throw mapForeignKeyViolation(error, input.projectId)
  }
}

export type FrictionStatus = "open" | "resolved" | "all"

export type FrictionFilters = {
  /** A Project id, or "none" for Frictions with no Project. */
  projectId?: string
  impact?: Impact
  /** Defaults to "open". */
  status?: FrictionStatus
  /** Case-insensitive substring of the Friction text; blank is ignored. */
  search?: string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Frictions matching every given filter, newest first. */
export async function listFrictions(
  filters: FrictionFilters = {}
): Promise<Friction[]> {
  const where: string[] = []
  const params: unknown[] = []
  const add = (clause: string, value: unknown) => {
    params.push(value)
    where.push(clause.replace("?", `$${params.length}`))
  }

  const status = filters.status ?? "open"
  if (status === "open") where.push("resolved_at is null")
  if (status === "resolved") where.push("resolved_at is not null")

  if (filters.projectId === "none") {
    where.push("project_id is null")
  } else if (filters.projectId !== undefined) {
    // A malformed id matches no Project.
    if (!UUID.test(filters.projectId)) return []
    add("project_id = ?", filters.projectId)
  }

  if (filters.impact !== undefined) add("impact = ?", filters.impact)

  const search = filters.search?.trim()
  if (search) {
    const escaped = search.replace(/[\\%_]/g, "\\$&")
    add("text ilike ? escape '\\'", `%${escaped}%`)
  }

  const { rows } = await pool().query<FrictionRow>(
    `select ${COLUMNS} from friction
     ${where.length ? `where ${where.join(" and ")}` : ""}
     order by created_at desc, id desc`,
    params
  )
  return rows.map(toFriction)
}

/** Runs an update/delete and maps "no row" (or a malformed id) to not-found. */
async function mutate(
  id: string,
  sql: string,
  params: unknown[] = []
): Promise<Friction> {
  if (!UUID.test(id)) throw new FrictionNotFoundError(id)
  const { rows } = await pool().query<FrictionRow>(sql, [id, ...params])
  if (rows.length === 0) throw new FrictionNotFoundError(id)
  return toFriction(rows[0])
}

/**
 * Changes a Friction's text, Impact and/or Project (`null` clears it);
 * omitted fields stay as they are.
 */
export async function editFriction(
  id: string,
  changes: { text?: string; impact?: Impact; projectId?: string | null }
): Promise<Friction> {
  let text: string | null = null
  if (changes.text !== undefined) {
    text = changes.text.trim()
    if (text === "") throw new EmptyFrictionTextError()
  }
  try {
    return await mutate(
      id,
      `update friction
     set text = coalesce($2, text),
         impact = coalesce($3, impact),
         project_id = case when $4 then $5::uuid else project_id end,
         updated_at = clock_timestamp()
     where id = $1
     returning ${COLUMNS}`,
      [
        text,
        changes.impact ?? null,
        changes.projectId !== undefined,
        changes.projectId ?? null,
      ]
    )
  } catch (error) {
    throw mapForeignKeyViolation(error, changes.projectId)
  }
}

/** Permanently removes a Friction. */
export async function deleteFriction(id: string): Promise<void> {
  await mutate(id, `delete from friction where id = $1 returning ${COLUMNS}`)
}

/** Marks a Friction Resolved, recording the resolution date. */
export async function resolveFriction(id: string): Promise<Friction> {
  return mutate(
    id,
    `update friction
     set resolved_at = coalesce(resolved_at, now()), updated_at = clock_timestamp()
     where id = $1
     returning ${COLUMNS}`
  )
}

/** Reopens a Resolved Friction, clearing its resolution date. */
export async function reopenFriction(id: string): Promise<Friction> {
  return mutate(
    id,
    `update friction
     set resolved_at = null, updated_at = clock_timestamp()
     where id = $1
     returning ${COLUMNS}`
  )
}
