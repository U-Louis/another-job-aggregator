import { fetchApi } from "../../../sources/api/fetch.ts"
import { buildCompanyQuery, organizationUrl, searchQueries } from "./query.ts"
import {
  wttjCompanyQuerySchema,
  type WttjCompanyHit,
  type WttjCompanyQuery,
} from "./schema.ts"

function pageOf(payload: unknown): { hits: WttjCompanyHit[]; nbPages: number } {
  if (typeof payload !== "object" || payload === null) {
    return { hits: [], nbPages: 1 }
  }
  const results = (payload as { results?: { hits?: WttjCompanyHit[]; nbPages?: number }[] })
    .results
  const first = results?.[0]
  return {
    hits: Array.isArray(first?.hits) ? first.hits : [],
    nbPages: typeof first?.nbPages === "number" ? first.nbPages : 1,
  }
}

async function websiteFor(slug: string): Promise<string | undefined> {
  try {
    const payload = await fetchApi({
      url: organizationUrl(slug),
      headers: { Accept: "application/json" },
    })
    if (typeof payload !== "object" || payload === null) {
      return undefined
    }
    const url = (payload as { organization?: { media_website_url?: string | null } })
      .organization?.media_website_url
    const trimmed = url?.trim() ?? ""
    return trimmed.length > 0 ? trimmed : undefined
  } catch {
    return undefined
  }
}

async function enrich(hits: WttjCompanyHit[]): Promise<WttjCompanyHit[]> {
  const enriched: WttjCompanyHit[] = new Array(hits.length)
  let next = 0

  async function worker(): Promise<void> {
    while (next < hits.length) {
      const index = next
      next += 1
      const hit = hits[index]
      if (hit === undefined) {
        continue
      }
      const slug = hit.slug?.trim()
      const mediaWebsiteUrl = slug ? await websiteFor(slug) : undefined
      enriched[index] = { ...hit, media_website_url: mediaWebsiteUrl }
    }
  }

  const workers = Math.min(5, hits.length)
  await Promise.all(Array.from({ length: workers }, () => worker()))
  return enriched
}

export async function fetchWttjCompanies(
  rawQuery: unknown,
): Promise<{ hits: WttjCompanyHit[] }> {
  const query = wttjCompanyQuerySchema.parse(rawQuery)
  const hits: WttjCompanyHit[] = []
  const seen = new Set<string>()

  for (const search of searchQueries(query)) {
    await collectSearch(query, search, hits, seen)
  }

  return { hits: await enrich(hits) }
}

async function collectSearch(
  query: WttjCompanyQuery,
  search: string,
  hits: WttjCompanyHit[],
  seen: Set<string>,
): Promise<void> {
  for (let page = 0; page < query.max_pages; page++) {
    const payload = await fetchApi(buildCompanyQuery(query, search, page))
    const current = pageOf(payload)
    for (const hit of current.hits) {
      const id = hit.slug ?? hit.name ?? JSON.stringify(hit)
      if (seen.has(id)) {
        continue
      }
      seen.add(id)
      hits.push(hit)
    }
    if (current.hits.length === 0 || page + 1 >= current.nbPages) {
      return
    }
  }
}
