import { pool } from "./db"
import {
  DuplicateProjectNameError,
  EmptyProjectNameError,
  ProjectNotFoundError,
} from "./errors"

export type Project = {
  id: string
  name: string
}

const UNIQUE_VIOLATION = "23505"

/** Creates a Project; names are unique ignoring case and surrounding spaces. */
export async function createProject(input: { name: string }): Promise<Project> {
  const name = input.name.trim()
  if (name === "") throw new EmptyProjectNameError()
  try {
    const { rows } = await pool().query<Project>(
      `insert into project (name) values ($1) returning id, name`,
      [name]
    )
    return rows[0]
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      throw new DuplicateProjectNameError(name)
    }
    throw error
  }
}

/** A Project with the number of Frictions attached to it (Resolved included). */
export type ProjectSummary = Project & { frictionCount: number }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Renames a Project under the same rules as creation. */
export async function renameProject(
  id: string,
  input: { name: string }
): Promise<Project> {
  const name = input.name.trim()
  if (name === "") throw new EmptyProjectNameError()
  if (!UUID.test(id)) throw new ProjectNotFoundError(id)
  try {
    const { rows } = await pool().query<Project>(
      `update project set name = $2 where id = $1 returning id, name`,
      [id, name]
    )
    if (rows.length === 0) throw new ProjectNotFoundError(id)
    return rows[0]
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      throw new DuplicateProjectNameError(name)
    }
    throw error
  }
}

/**
 * Deletes a Project. Its Frictions stay in the log with no Project; returns
 * how many were affected.
 */
export async function deleteProject(id: string): Promise<number> {
  if (!UUID.test(id)) throw new ProjectNotFoundError(id)
  const { rows } = await pool().query<{ count: number }>(
    `with deleted as (delete from project where id = $1 returning id)
     select (select count(*)::int from friction where project_id = $1) as count
     from deleted`,
    [id]
  )
  if (rows.length === 0) throw new ProjectNotFoundError(id)
  return rows[0].count
}

/** All Projects with their Friction counts, ordered by name. */
export async function listProjects(): Promise<ProjectSummary[]> {
  const { rows } = await pool().query<ProjectSummary>(
    `select p.id, p.name, count(f.id)::int as "frictionCount"
     from project p
     left join friction f on f.project_id = p.id
     group by p.id
     order by lower(p.name), p.id`
  )
  return rows
}
