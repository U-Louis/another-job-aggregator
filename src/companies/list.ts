import { normalizeTech } from "./stack.ts"
import type { Company, Lane } from "./types.ts"

export type ListFilter = {
  tech?: string
  lane?: Lane
}

function inScope(company: Company): boolean {
  return company.core && (company.lane === "normandy" || company.lane === "remote-fr")
}

export function selectCompanies(
  companies: Company[],
  filter: ListFilter = {},
): Company[] {
  const tech = filter.tech === undefined ? undefined : normalizeTech(filter.tech)

  return companies
    .filter(inScope)
    .filter((company) => filter.lane === undefined || company.lane === filter.lane)
    .filter(
      (company) =>
        tech === undefined ||
        tech.length === 0 ||
        company.stack.some((entry) => entry.tech === tech),
    )
    .sort(
      (a, b) =>
        b.pools - a.pools ||
        (a.names[0] ?? a.domain).localeCompare(b.names[0] ?? b.domain),
    )
}
