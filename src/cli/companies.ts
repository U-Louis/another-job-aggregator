import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { parse } from "yaml"
import { z } from "zod"
import { registrableDomain } from "../companies/domain.ts"
import { loadInterest } from "../companies/interest.ts"
import { selectCompanies } from "../companies/list.ts"
import { pageRows, renderCompanyPage } from "../companies/page.ts"
import { companySource } from "../companies/sources/registry.ts"
import {
  DEFAULT_COMPANIES_DIR,
  importSightings,
  loadCompanies,
  loadSightings,
  markStatus,
} from "../companies/store.ts"
import {
  companyStatusSchema,
  laneSchema,
  type Company,
  type Sighting,
} from "../companies/types.ts"

const usage = `Usage:
  npm run companies -- import --source <welovedev|wttj> <payload.json>
  npm run companies -- fetch --conf <configs/companies/source.yaml>
  npm run companies -- list [--tech <name>] [--lane normandy|remote-fr]
  npm run companies -- page
  npm run companies -- mark <domain> <new|review|shortlist|asked|pass>`

const confSchema = z.object({
  source: z.string().min(1),
  query: z.unknown().optional(),
})

function flag(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(name)
  if (index === -1) {
    return undefined
  }
  const value = argv[index + 1]
  if (value === undefined || value.startsWith("-")) {
    return undefined
  }
  return value
}

function positional(argv: string[]): string[] {
  const values: string[] = []
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === undefined) {
      continue
    }
    if (token.startsWith("--")) {
      i += 1
      continue
    }
    values.push(token)
  }
  return values
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to read ${path}: ${reason}`)
  }
}

function stamp(sightings: Sighting[], source: string): Sighting[] {
  return sightings.map((sighting) => ({ ...sighting, source }))
}

function formatCompany(company: Company): string {
  const name = company.names[0] ?? company.domain
  const techs = company.stack.map((entry) => entry.tech).join(", ")
  return [
    `${name}  ${company.domain}  ${company.lane}  pools=${company.pools}  ${company.kind}  ${company.headcount}  spontanee=${company.spontanee}  ${company.status}`,
    techs.length > 0 ? `  ${techs}` : "",
  ]
    .filter((line) => line.length > 0)
    .join("\n")
}

async function fetchSource(confPath: string, dir: string): Promise<void> {
  let raw: unknown
  try {
    raw = parse(readFileSync(confPath, "utf8"))
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to read config ${confPath}: ${reason}`)
  }
  const conf = confSchema.parse(raw)
  const source = companySource(conf.source)
  const payload = await source.fetchPayload(conf.query ?? {})
  const out = `payloads/companies/${conf.source}.json`
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, `${JSON.stringify(payload, null, 2)}\n`)
  const sightings = stamp(source.adapt(payload), conf.source)
  const companies = importSightings(dir, loadInterest(flag(process.argv, "--interest")), sightings)
  console.log(
    `Saved ${sightings.length} sightings from ${conf.source} → ${out} (${companies.length} companies)`,
  )
}

function importPayload(argv: string[], dir: string): void {
  const sourceId = flag(argv, "--source")
  const path = positional(argv).at(-1)
  if (sourceId === undefined || path === undefined) {
    console.error(usage)
    process.exit(1)
  }
  const source = companySource(sourceId)
  const sightings = stamp(source.adapt(readJson(path)), sourceId)
  const companies = importSightings(
    dir,
    loadInterest(flag(argv, "--interest")),
    sightings,
  )
  console.log(
    `Imported ${sightings.length} sightings from ${sourceId} (${companies.length} companies)`,
  )
}

function listCompanies(argv: string[], dir: string): void {
  const laneFlag = flag(argv, "--lane")
  const lane = laneFlag === undefined ? undefined : laneSchema.parse(laneFlag)
  const selected = selectCompanies(loadCompanies(dir), {
    tech: flag(argv, "--tech"),
    lane,
  })
  if (selected.length === 0) {
    console.log("No matching companies.")
    return
  }
  console.log(selected.map(formatCompany).join("\n"))
}

function writePage(argv: string[], dir: string): void {
  const interest = loadInterest(flag(argv, "--interest"))
  const html = renderCompanyPage({
    rows: pageRows(selectCompanies(loadCompanies(dir)), loadSightings(dir)),
    coreTechs: interest.coreTechs,
    generatedAt: new Date().toISOString().slice(0, 10),
  })
  const out = join(dir, "index.html")
  mkdirSync(dir, { recursive: true })
  writeFileSync(out, html)
  console.log(resolve(out))
}

function markCompany(argv: string[], dir: string): void {
  const [domainArg, statusArg] = positional(argv)
  if (domainArg === undefined || statusArg === undefined) {
    console.error(usage)
    process.exit(1)
  }
  const domain = registrableDomain(domainArg)
  if (domain === undefined) {
    throw new Error(`Not a domain: ${domainArg}`)
  }
  const status = companyStatusSchema.parse(statusArg)
  const company = markStatus(dir, domain, status)
  console.log(`${company.domain} → ${company.status}`)
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2)
  const command = argv[0]
  const rest = argv.slice(1)
  const dir = flag(rest, "--dir") ?? DEFAULT_COMPANIES_DIR

  if (command === "import") {
    importPayload(rest, dir)
    return
  }
  if (command === "fetch") {
    const confPath = flag(rest, "--conf")
    if (confPath === undefined) {
      console.error(usage)
      process.exit(1)
    }
    await fetchSource(confPath, dir)
    return
  }
  if (command === "list") {
    listCompanies(rest, dir)
    return
  }
  if (command === "page") {
    writePage(rest, dir)
    return
  }
  if (command === "mark") {
    markCompany(rest, dir)
    return
  }
  console.error(usage)
  process.exit(1)
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
