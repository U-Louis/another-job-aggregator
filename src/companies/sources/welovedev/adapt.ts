import { registrableDomain } from "../../domain.ts"
import type { CompanyKind, Sighting, Spontanee } from "../../types.ts"
import { welovedevLocation } from "./geo.ts"
import {
  welovedevCompanyHitSchema,
  welovedevCompanyPayloadSchema,
  type WelovedevCompanyHit,
} from "./schema.ts"

export const WELOVEDEV_COMPANY_BASE = "https://welovedevs.com/app/company"

const PRODUCT_TYPES = new Set([2, 4, 5])
const AGENCY_TYPES = new Set([3, 6, 7])

export function companyKind(type: number | string | null | undefined): CompanyKind {
  const value = typeof type === "number" ? type : Number(type)
  if (!Number.isInteger(value)) {
    return "unknown"
  }
  if (PRODUCT_TYPES.has(value)) {
    return "product"
  }
  if (AGENCY_TYPES.has(value)) {
    return "agency"
  }
  return "unknown"
}

export function companySpontanee(
  doNotAccept: boolean | null | undefined,
): Spontanee {
  if (doNotAccept === true) {
    return "no"
  }
  if (doNotAccept === false) {
    return "yes"
  }
  return "unknown"
}

function rawHits(payload: unknown): unknown[] {
  const parsed = welovedevCompanyPayloadSchema.parse(payload)
  if ("hits" in parsed && Array.isArray(parsed.hits)) {
    return parsed.hits
  }
  const results = parsed.results
  if (!Array.isArray(results)) {
    return []
  }
  return results.flatMap((result: { hits?: unknown[] }) => result.hits ?? [])
}

function headcountOf(hit: WelovedevCompanyHit): string {
  const count = hit.description?.employeesCount
  if (count === undefined) {
    return ""
  }
  return String(count)
}

export function adaptWelovedevCompanies(payload: unknown): Sighting[] {
  const sightings: Sighting[] = []

  for (const rawHit of rawHits(payload)) {
    const parsedHit = welovedevCompanyHitSchema.safeParse(rawHit)
    if (!parsedHit.success) {
      continue
    }
    const hit = parsedHit.data
    const website = hit.description?.url?.trim() ?? ""
    const domain = registrableDomain(website)
    if (domain === undefined) {
      continue
    }

    const alias = hit.seoAlias?.trim()
    const technologies = hit.technicalDetails?.technologies ?? []

    sightings.push({
      source: "welovedev",
      url: alias ? `${WELOVEDEV_COMPANY_BASE}/${alias}` : website,
      name: hit.description?.companyName?.trim() ?? domain,
      domain,
      stack: technologies
        .map((technology) => technology.name?.trim() ?? "")
        .filter((name) => name.length > 0),
      stackKind: "declared",
      location: welovedevLocation(hit._geoloc ?? []),
      remote: hit.description?.acceptRemote?.trim() ?? "",
      headcount: headcountOf(hit),
      kind: companyKind(hit.description?.type),
      spontanee: companySpontanee(hit.superlikeRequirements?.doNotAccept),
    })
  }

  return sightings
}
