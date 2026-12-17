"use server"

import { requireOwner } from "@/lib/auth/owner"
import { buildExport, type FrictionExport } from "@/lib/friction-log"
import type { FrictionFilters } from "@/lib/friction-log"

export async function buildExportAction(
  filters: FrictionFilters,
  timeZone: string
): Promise<FrictionExport> {
  await requireOwner()
  return buildExport(filters, { timeZone })
}
