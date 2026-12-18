/** Thrown when a custom Export prompt is empty or whitespace-only. */
export class EmptyExportPromptError extends Error {
  constructor() {
    super("Export prompt must not be empty")
    this.name = "EmptyExportPromptError"
  }
}

/** Thrown when a Friction's text is empty or whitespace-only. */
export class EmptyFrictionTextError extends Error {
  constructor() {
    super("Friction text must not be empty")
    this.name = "EmptyFrictionTextError"
  }
}

/** Thrown when an operation targets a Friction that does not exist. */
export class FrictionNotFoundError extends Error {
  constructor(id: string) {
    super(`Friction not found: ${id}`)
    this.name = "FrictionNotFoundError"
  }
}

/** Thrown when a Project's name is empty or whitespace-only. */
export class EmptyProjectNameError extends Error {
  constructor() {
    super("Project name must not be empty")
    this.name = "EmptyProjectNameError"
  }
}

/** Thrown when a Project name is already taken (case/whitespace-insensitive). */
export class DuplicateProjectNameError extends Error {
  constructor(name: string) {
    super(`Project name already used: ${name}`)
    this.name = "DuplicateProjectNameError"
  }
}

/** Thrown when an operation targets a Project that does not exist. */
export class ProjectNotFoundError extends Error {
  constructor(id: string) {
    super(`Project not found: ${id}`)
    this.name = "ProjectNotFoundError"
  }
}
