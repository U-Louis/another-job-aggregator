import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { z } from "zod"
import { mergeCompanies } from "./merge.ts"
import {
  companySchema,
  sightingSchema,
  type Company,
  type CompanyStatus,
  type Interest,
  type Sighting,
} from "./types.ts"

export const DEFAULT_COMPANIES_DIR = "data/companies"

const sightingsFileSchema = z.array(sightingSchema)
const companiesFileSchema = z.array(companySchema)

export function sightingKey(sighting: Sighting): string {
  return [sighting.source, sighting.domain, sighting.url, sighting.location].join(
    "\n",
  )
}

export function upsertSightings(
  existing: Sighting[],
  incoming: Sighting[],
): Sighting[] {
  const byKey = new Map<string, Sighting>()
  for (const sighting of existing) {
    byKey.set(sightingKey(sighting), sighting)
  }
  for (const sighting of incoming) {
    byKey.set(sightingKey(sighting), sighting)
  }
  return [...byKey.values()]
}

function readJson(path: string): unknown | undefined {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === "ENOENT") {
      return undefined
    }
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to read ${path}: ${reason}`)
  }
}

export function loadSightings(dir: string): Sighting[] {
  const parsed = readJson(join(dir, "sightings.json"))
  if (parsed === undefined) {
    return []
  }
  return sightingsFileSchema.parse(parsed)
}

export function loadCompanies(dir: string): Company[] {
  const parsed = readJson(join(dir, "companies.json"))
  if (parsed === undefined) {
    return []
  }
  return companiesFileSchema.parse(parsed)
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

export function statusByDomain(companies: Company[]): Map<string, CompanyStatus> {
  return new Map(companies.map((company) => [company.domain, company.status]))
}

export function saveStore(
  dir: string,
  sightings: Sighting[],
  interest: Interest,
  previous: Company[] = loadCompanies(dir),
): Company[] {
  const companies = mergeCompanies(
    sightings,
    interest,
    statusByDomain(previous),
  )
  writeJson(join(dir, "sightings.json"), sightings)
  writeJson(join(dir, "companies.json"), companies)
  return companies
}

export function importSightings(
  dir: string,
  interest: Interest,
  incoming: Sighting[],
): Company[] {
  const sightings = upsertSightings(loadSightings(dir), incoming)
  return saveStore(dir, sightings, interest)
}

export function markStatus(
  dir: string,
  domain: string,
  status: CompanyStatus,
): Company {
  const companies = loadCompanies(dir)
  const index = companies.findIndex((company) => company.domain === domain)
  if (index === -1) {
    throw new Error(`No company for domain ${domain}`)
  }
  const updated = companies.map((company, i) =>
    i === index ? { ...company, status } : company,
  )
  writeJson(join(dir, "companies.json"), updated)
  const marked = updated[index]
  if (marked === undefined) {
    throw new Error(`No company for domain ${domain}`)
  }
  return marked
}
