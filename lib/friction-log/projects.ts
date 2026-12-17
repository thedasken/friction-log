import { pool } from "./db"
import { DuplicateProjectNameError, EmptyProjectNameError } from "./errors"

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

/** All Projects, ordered by name. */
export async function listProjects(): Promise<Project[]> {
  const { rows } = await pool().query<Project>(
    `select id, name from project order by lower(name), id`
  )
  return rows
}
