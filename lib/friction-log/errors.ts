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
