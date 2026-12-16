/** Thrown when a Friction's text is empty or whitespace-only. */
export class EmptyFrictionTextError extends Error {
  constructor() {
    super("Friction text must not be empty")
    this.name = "EmptyFrictionTextError"
  }
}
