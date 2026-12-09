import { sightingLane } from "./lane.ts"
import { normalizeTech } from "./stack.ts"
import type {
  Company,
  CompanyKind,
  CompanyStatus,
  Interest,
  Lane,
  Sighting,
  Spontanee,
  StackEntry,
  StackKind,
} from "./types.ts"

const LANE_RANK: Record<Lane, number> = {
  out: 0,
  "remote-fr": 1,
  normandy: 2,
}

const WELOVEDEV_SOURCE = "welovedev"

function collectStack(sightings: Sighting[], ignored: Set<string>): StackEntry[] {
  const byTech = new Map<
    string,
    { sources: Set<string>; kinds: Set<StackKind> }
  >()

  for (const sighting of sightings) {
    for (const raw of sighting.stack) {
      const tech = normalizeTech(raw)
      if (tech.length === 0 || ignored.has(tech)) {
        continue
      }
      const entry = byTech.get(tech) ?? {
        sources: new Set<string>(),
        kinds: new Set<StackKind>(),
      }
      entry.sources.add(sighting.source)
      entry.kinds.add(sighting.stackKind)
      byTech.set(tech, entry)
    }
  }

  return [...byTech.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([tech, entry]) => ({
      tech,
      sources: [...entry.sources].sort(),
      kinds: [...entry.kinds].sort(),
    }))
}

function isCore(stack: StackEntry[], coreTechs: string[]): boolean {
  const wanted = new Set(coreTechs.map((tech) => normalizeTech(tech)))
  return stack.some(
    (entry) =>
      wanted.has(entry.tech) &&
      entry.kinds.some((kind) => kind === "declared" || kind === "hiring"),
  )
}

function mergeKind(sightings: Sighting[]): CompanyKind {
  if (sightings.some((sighting) => sighting.kind === "agency")) {
    return "agency"
  }
  if (sightings.some((sighting) => sighting.kind === "product")) {
    return "product"
  }
  return "unknown"
}

function mergeSpontanee(sightings: Sighting[]): Spontanee {
  const welovedev = sightings.filter(
    (sighting) => sighting.source === WELOVEDEV_SOURCE,
  )
  if (welovedev.some((sighting) => sighting.spontanee === "yes")) {
    return "yes"
  }
  if (welovedev.some((sighting) => sighting.spontanee === "no")) {
    return "no"
  }
  if (sightings.some((sighting) => sighting.spontanee === "yes")) {
    return "yes"
  }
  if (sightings.some((sighting) => sighting.spontanee === "no")) {
    return "no"
  }
  return "unknown"
}

function mergeHeadcount(sightings: Sighting[]): string {
  const declared = sightings.find(
    (sighting) =>
      sighting.stackKind === "declared" && sighting.headcount.trim().length > 0,
  )
  if (declared) {
    return declared.headcount
  }
  return (
    sightings.find((sighting) => sighting.headcount.trim().length > 0)
      ?.headcount ?? ""
  )
}

function mergeNames(sightings: Sighting[]): string[] {
  const preferred = sightings.find(
    (sighting) =>
      sighting.stackKind === "declared" && sighting.name.trim().length > 0,
  )?.name
  const names: string[] = []
  const seen = new Set<string>()

  const push = (name: string | undefined) => {
    const trimmed = name?.trim() ?? ""
    if (trimmed.length === 0) {
      return
    }
    const key = trimmed.toLowerCase()
    if (seen.has(key)) {
      return
    }
    seen.add(key)
    names.push(trimmed)
  }

  push(preferred)
  for (const sighting of sightings) {
    push(sighting.name)
  }
  return names
}

function mergeLane(sightings: Sighting[], interest: Interest): Lane {
  let best: Lane = "out"
  for (const sighting of sightings) {
    const lane = sightingLane(sighting, interest)
    if (LANE_RANK[lane] > LANE_RANK[best]) {
      best = lane
    }
  }
  return best
}

export function mergeCompanies(
  sightings: Sighting[],
  interest: Interest,
  statuses: ReadonlyMap<string, CompanyStatus> = new Map(),
): Company[] {
  const ignored = new Set(interest.ignoredStack.map((tech) => normalizeTech(tech)))
  const byDomain = new Map<string, Sighting[]>()

  for (const sighting of sightings) {
    if (sighting.domain.trim().length === 0) {
      continue
    }
    const group = byDomain.get(sighting.domain) ?? []
    group.push(sighting)
    byDomain.set(sighting.domain, group)
  }

  return [...byDomain.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([domain, group]) => {
      const stack = collectStack(group, ignored)
      return {
        domain,
        names: mergeNames(group),
        stack,
        core: isCore(stack, interest.coreTechs),
        lane: mergeLane(group, interest),
        kind: mergeKind(group),
        headcount: mergeHeadcount(group),
        spontanee: mergeSpontanee(group),
        pools: new Set(group.map((sighting) => sighting.source)).size,
        status: statuses.get(domain) ?? "new",
      }
    })
}
