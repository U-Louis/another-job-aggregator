import { registrableDomain } from "../../domain.ts"
import type { CompanyKind, Sighting, Spontanee } from "../../types.ts"
import {
  wttjCompanyHitSchema,
  wttjCompanyPayloadSchema,
  type WttjCompanyHit,
} from "./schema.ts"

export const WTTJ_COMPANY_BASE = "https://www.welcometothejungle.com/fr/companies"

export function companyKind(profileType: string | undefined): CompanyKind {
  const folded = profileType?.trim().toLowerCase() ?? ""
  if (folded.length === 0 || folded === "standard") {
    return "unknown"
  }
  if (/agency|esn|consult/.test(folded)) {
    return "agency"
  }
  return "unknown"
}

export function companySpontanee(
  value: boolean | null | undefined,
): Spontanee {
  if (value === true) {
    return "yes"
  }
  if (value === false) {
    return "no"
  }
  return "unknown"
}

export function officeLocation(hit: WttjCompanyHit): string {
  return (hit.offices ?? [])
    .map((office) =>
      [office.city, office.district, office.state, office.country_code]
        .map((part) => part?.trim() ?? "")
        .filter((part) => part.length > 0)
        .join(", "),
    )
    .filter((line) => line.length > 0)
    .join(" | ")
}

function headcountOf(hit: WttjCompanyHit): string {
  const label = hit.size?.fr?.trim()
  if (label) {
    return label
  }
  if (hit.nb_employees !== undefined) {
    return String(hit.nb_employees)
  }
  return ""
}

export function adaptWttjCompanies(payload: unknown): Sighting[] {
  const parsed = wttjCompanyPayloadSchema.parse(payload)
  const sightings: Sighting[] = []

  for (const rawHit of parsed.hits) {
    const parsedHit = wttjCompanyHitSchema.safeParse(rawHit)
    if (!parsedHit.success) {
      continue
    }
    const hit = parsedHit.data
    const website = hit.media_website_url?.trim() ?? ""
    const domain = registrableDomain(website)
    if (domain === undefined) {
      continue
    }

    const slug = hit.slug?.trim()
    sightings.push({
      source: "wttj",
      url: slug ? `${WTTJ_COMPANY_BASE}/${slug}` : website,
      name: hit.name?.trim() ?? domain,
      domain,
      stack: (hit.tools ?? [])
        .map((tool) => tool.name?.trim() ?? "")
        .filter((name) => name.length > 0),
      stackKind: "declared",
      location: officeLocation(hit),
      remote: "",
      headcount: headcountOf(hit),
      kind: companyKind(hit.profile_type),
      spontanee: companySpontanee(hit.accepts_spontaneous_application),
    })
  }

  return sightings
}
