import { pool } from "./db"
import { EmptyExportPromptError } from "./errors"

const DEFAULT_EXPORT_PROMPT = `You are analysing a log of frictions: small annoyances and problems noted down as they happened. The JSON below lists them (impact is "high" or "low"; status is "open" or "resolved").

1. Group the frictions into recurring problems, naming each group and listing the frictions it contains.
2. Rank the groups by how much they matter, using impact, frequency and whether they are still open.
3. For each group, propose concrete solutions, starting with the cheapest one that would help.

Flag frictions that do not fit any group rather than forcing them in.`

/** Returns the effective analysis prompt, including the default after a reset. */
export async function getExportPrompt(): Promise<string> {
  const { rows } = await pool().query<{ export_prompt: string | null }>(
    "select export_prompt from settings where singleton"
  )
  return rows[0].export_prompt ?? DEFAULT_EXPORT_PROMPT
}

/** Saves a custom analysis prompt; null restores the default. */
export async function setExportPrompt(prompt: string | null): Promise<void> {
  if (prompt !== null && !prompt.trim()) throw new EmptyExportPromptError()

  await pool().query("update settings set export_prompt = $1 where singleton", [
    prompt,
  ])
}
