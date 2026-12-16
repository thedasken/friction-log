import { pool } from "./db"
import { EmptyFrictionTextError } from "./errors"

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

/** Records a new open Friction; Low impact and no Project unless given. */
export async function captureFriction(input: {
  text: string
  impact?: Impact
  projectId?: string | null
}): Promise<Friction> {
  const text = input.text.trim()
  if (text === "") throw new EmptyFrictionTextError()
  const { rows } = await pool().query<FrictionRow>(
    `insert into friction (text, impact, project_id)
     values ($1, $2, $3)
     returning ${COLUMNS}`,
    [text, input.impact ?? "low", input.projectId ?? null]
  )
  return toFriction(rows[0])
}

/** Open Frictions, newest first. */
export async function listFrictions(): Promise<Friction[]> {
  const { rows } = await pool().query<FrictionRow>(
    `select ${COLUMNS} from friction
     where resolved_at is null
     order by created_at desc, id desc`
  )
  return rows.map(toFriction)
}
