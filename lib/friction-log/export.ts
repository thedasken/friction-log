import { listFrictions, type FrictionFilters } from "./frictions"
import { listProjects } from "./projects"

export const EXPORT_PROMPT = `You are analysing a log of frictions: small annoyances and problems noted down as they happened. The JSON below lists them (impact is "high" or "low"; status is "open" or "resolved").

1. Group the frictions into recurring problems, naming each group and listing the frictions it contains.
2. Rank the groups by how much they matter, using impact, frequency and whether they are still open.
3. For each group, propose concrete solutions, starting with the cheapest one that would help.

Flag frictions that do not fit any group rather than forcing them in.`

export type FrictionExport = {
  prompt: string
  json: string
  /** The prompt followed by the JSON: what the owner pastes into an LLM. */
  text: string
}

type ExportOptions = {
  /** IANA timezone of the client; dates carry its offset. Defaults to UTC. */
  timeZone?: string
  /** Export instant; defaults to the current time. */
  now?: Date
}

function offsetFormatter(timeZone: string): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  } catch {
    return offsetFormatter("UTC")
  }
}

/** ISO 8601 local time with offset, e.g. `2026-01-15T11:00:00.000+01:00`. */
function formatWithOffset(date: Date, formatter: Intl.DateTimeFormat): string {
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value])
  )
  const offset =
    parts.timeZoneName === "GMT"
      ? "+00:00"
      : parts.timeZoneName.replace("GMT", "").replace("\u2212", "-")
  const ms = String(date.getUTCMilliseconds()).padStart(3, "0")
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}.${ms}${offset}`
}

/**
 * Builds the Export of the Frictions matching `filters` (every Friction by
 * default, Resolved ones included): an analysis prompt and the JSON snapshot.
 */
export async function buildExport(
  filters: FrictionFilters = {},
  options: ExportOptions = {}
): Promise<FrictionExport> {
  const status = filters.status ?? "all"
  const search = filters.search?.trim() || null
  const [frictions, projects] = await Promise.all([
    listFrictions({ ...filters, status }),
    listProjects(),
  ])
  const projectNames = new Map(projects.map((p) => [p.id, p.name]))
  const format = offsetFormatter(options.timeZone ?? "UTC")

  const json = JSON.stringify(
    {
      exportedAt: formatWithOffset(options.now ?? new Date(), format),
      filters: {
        projectId: filters.projectId ?? null,
        impact: filters.impact ?? null,
        status,
        search,
      },
      count: frictions.length,
      frictions: frictions.map((f) => ({
        id: f.id,
        text: f.text,
        project: f.projectId ? (projectNames.get(f.projectId) ?? null) : null,
        impact: f.impact,
        status: f.resolvedAt ? "resolved" : "open",
        createdAt: formatWithOffset(f.createdAt, format),
        resolvedAt: f.resolvedAt
          ? formatWithOffset(f.resolvedAt, format)
          : null,
      })),
    },
    null,
    2
  )
  return { prompt: EXPORT_PROMPT, json, text: `${EXPORT_PROMPT}\n\n${json}` }
}
