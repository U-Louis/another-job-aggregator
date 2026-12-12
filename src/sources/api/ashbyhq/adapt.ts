import { createHash } from "node:crypto"
import { makeDedupKey } from "../../../core/normalize.ts"
import type { JobOffer, RemotePolicy } from "../../../types/job-offer.ts"
import {
  ashbyhqResponseSchema,
  type AshbyhqJob,
  type AshbyhqSalaryComponent,
} from "./schema.ts"

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&([a-z]+);/gi, (entity, name: string) =>
      NAMED_ENTITIES[name.toLowerCase()] ?? entity,
    )
    .replace(/\s+/g, " ")
    .trim()
}

function hashDigits(url: string): string {
  const hex = createHash("sha256").update(url).digest("hex")
  const decimal = BigInt(`0x${hex}`).toString(10)
  return decimal.slice(0, 5).padStart(5, "0")
}

function resolveCompany(url: string): string {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === "jobs.ashbyhq.com") {
      const segment = parsed.pathname.split("/").filter((part) => part.length > 0)[0]
      if (segment) {
        return decodeURIComponent(segment)
      }
    }
  } catch {
    // not a URL; fall through to the hash fallback
  }
  return `unknown (${hashDigits(url)})`
}

function resolveLocation(job: AshbyhqJob): string {
  const primary = job.location?.trim() ?? ""
  if (primary) {
    return primary
  }
  return (job.secondaryLocations ?? [])
    .map((entry) => entry.location?.trim() ?? "")
    .filter((location) => location.length > 0)
    .join(", ")
}

export function resolveRemote(job: AshbyhqJob): RemotePolicy {
  const workplace = job.workplaceType?.trim().toLowerCase() ?? ""
  if (workplace === "hybrid") {
    return "hybrid"
  }
  if (workplace === "remote" || job.isRemote === true) {
    return "remote"
  }
  if (workplace === "onsite") {
    return "onsite"
  }
  return "unknown"
}

function firstSalary(job: AshbyhqJob): AshbyhqSalaryComponent | undefined {
  for (const tier of job.compensation?.compensationTiers ?? []) {
    for (const component of tier.components ?? []) {
      if (component.compensationType === "Salary") {
        return component
      }
    }
  }
  return undefined
}

export function formatSalary(job: AshbyhqJob): string {
  const component = firstSalary(job)
  if (!component || component.minValue == null) {
    return ""
  }

  const range =
    component.maxValue != null
      ? `${component.minValue} - ${component.maxValue}`
      : `${component.minValue}+`
  const currency = component.currencyCode?.trim() ?? ""
  if (!currency) {
    return range
  }
  return `${range} ${currency}`
}

function resolveDescription(job: AshbyhqJob): string {
  const plain = job.descriptionPlain?.trim() ?? ""
  if (plain) {
    return plain
  }
  return stripHtml(job.descriptionHtml ?? "")
}

function normalizePublishedAt(value: string): string {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return new Date(0).toISOString()
  }
  return parsed.toISOString()
}

function resolveUrl(job: AshbyhqJob): string {
  const jobUrl = job.jobUrl.trim()
  if (jobUrl) {
    return jobUrl
  }
  return job.applyUrl?.trim() ?? ""
}

function adaptJob(job: AshbyhqJob): JobOffer | undefined {
  if (job.isListed === false) {
    return undefined
  }

  const title = job.title.trim()
  const url = resolveUrl(job)
  if (!title || !url) {
    return undefined
  }

  const company = resolveCompany(url)

  return {
    dedupKey: makeDedupKey(title, company),
    title,
    company,
    url,
    location: resolveLocation(job),
    remote: resolveRemote(job),
    salary: formatSalary(job),
    description: resolveDescription(job),
    publishedAt: normalizePublishedAt(job.publishedAt),
    source: "",
  }
}

export function adapt(rawPayload: unknown): JobOffer[] {
  const parsed = ashbyhqResponseSchema.parse(rawPayload)
  return parsed.jobs
    .map(adaptJob)
    .filter((offer): offer is JobOffer => offer !== undefined)
}
