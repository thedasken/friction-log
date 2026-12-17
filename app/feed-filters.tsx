import Link from "next/link"

import type {
  FrictionFilters,
  FrictionStatus,
  Impact,
  Project,
} from "@/lib/friction-log"

type SearchParams = { [key: string]: string | string[] | undefined }

const IMPACTS: Impact[] = ["high", "low"]
const STATUSES: FrictionStatus[] = ["open", "resolved", "all"]

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Reads the feed filters from URL search params; unknown values are ignored. */
export function parseFilters(params: SearchParams): FrictionFilters {
  const impact = first(params.impact)
  const status = first(params.status)
  return {
    projectId: first(params.project) || undefined,
    impact: IMPACTS.find((i) => i === impact),
    status: STATUSES.find((s) => s === status),
    search: first(params.q)?.trim() || undefined,
  }
}

/** True when any filter narrows the feed beyond the default (open Frictions). */
export function isFiltered(filters: FrictionFilters): boolean {
  return (
    filters.projectId !== undefined ||
    filters.impact !== undefined ||
    (filters.status !== undefined && filters.status !== "open") ||
    filters.search !== undefined
  )
}

function href(filters: FrictionFilters): string {
  const params = new URLSearchParams()
  if (filters.projectId) params.set("project", filters.projectId)
  if (filters.impact) params.set("impact", filters.impact)
  if (filters.status && filters.status !== "open") {
    params.set("status", filters.status)
  }
  if (filters.search) params.set("q", filters.search)
  const query = params.toString()
  return query ? `/?${query}` : "/"
}

function Chip({
  label,
  active,
  to,
}: {
  label: string
  active: boolean
  to: string
}) {
  return (
    <Link
      href={to}
      replace
      aria-current={active ? "true" : undefined}
      className={`rounded-full border px-3 py-1 text-sm ${active ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
    >
      {label}
    </Link>
  )
}

function ChipGroup({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-2"
    >
      {children}
    </div>
  )
}

export function FeedFilters({
  filters,
  projects,
}: {
  filters: FrictionFilters
  projects: Project[]
}) {
  const status = filters.status ?? "open"
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pt-4">
      <form action="/" className="flex gap-2">
        {filters.projectId && (
          <input type="hidden" name="project" value={filters.projectId} />
        )}
        {filters.impact && (
          <input type="hidden" name="impact" value={filters.impact} />
        )}
        {status !== "open" && (
          <input type="hidden" name="status" value={status} />
        )}
        <input
          type="search"
          name="q"
          defaultValue={filters.search ?? ""}
          aria-label="Rechercher une friction"
          placeholder="Rechercher…"
          className="h-9 min-w-0 flex-1 rounded-md border bg-transparent px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          className="h-9 rounded-md border px-3 text-sm hover:bg-muted"
        >
          Rechercher
        </button>
      </form>
      <ChipGroup label="Filtrer par projet">
        <Chip
          label="Tous les projets"
          active={filters.projectId === undefined}
          to={href({ ...filters, projectId: undefined })}
        />
        <Chip
          label="Aucun projet"
          active={filters.projectId === "none"}
          to={href({ ...filters, projectId: "none" })}
        />
        {projects.map((project) => (
          <Chip
            key={project.id}
            label={project.name}
            active={filters.projectId === project.id}
            to={href({ ...filters, projectId: project.id })}
          />
        ))}
      </ChipGroup>
      <ChipGroup label="Filtrer par impact">
        <Chip
          label="Tous les impacts"
          active={filters.impact === undefined}
          to={href({ ...filters, impact: undefined })}
        />
        <Chip
          label="Impact élevé"
          active={filters.impact === "high"}
          to={href({ ...filters, impact: "high" })}
        />
        <Chip
          label="Impact faible"
          active={filters.impact === "low"}
          to={href({ ...filters, impact: "low" })}
        />
      </ChipGroup>
      <ChipGroup label="Filtrer par statut">
        <Chip
          label="Ouvertes"
          active={status === "open"}
          to={href({ ...filters, status: "open" })}
        />
        <Chip
          label="Résolues"
          active={status === "resolved"}
          to={href({ ...filters, status: "resolved" })}
        />
        <Chip
          label="Toutes"
          active={status === "all"}
          to={href({ ...filters, status: "all" })}
        />
      </ChipGroup>
    </div>
  )
}
