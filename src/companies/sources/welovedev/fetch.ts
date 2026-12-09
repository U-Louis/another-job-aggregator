import { fetchApi } from "../../../sources/api/fetch.ts"
import { buildCompanyQuery, searchQueries } from "./query.ts"
import {
  welovedevCompanyQuerySchema,
  type WelovedevCompanyHit,
  type WelovedevCompanyQuery,
} from "./schema.ts"

const pageSchema = {
  hits: [] as WelovedevCompanyHit[],
  nbPages: 1,
}

function pageOf(payload: unknown): { hits: WelovedevCompanyHit[]; nbPages: number } {
  if (typeof payload !== "object" || payload === null) {
    return pageSchema
  }
  const record = payload as {
    hits?: WelovedevCompanyHit[]
    nbPages?: number
  }
  return {
    hits: Array.isArray(record.hits) ? record.hits : [],
    nbPages: typeof record.nbPages === "number" ? record.nbPages : 1,
  }
}

export async function fetchWelovedevCompanies(
  rawQuery: unknown,
): Promise<{ hits: WelovedevCompanyHit[] }> {
  const query = welovedevCompanyQuerySchema.parse(rawQuery)
  const hits: WelovedevCompanyHit[] = []
  const seen = new Set<string>()

  for (const search of searchQueries(query)) {
    await collectSearch(query, search, hits, seen)
  }

  return { hits }
}

async function collectSearch(
  query: WelovedevCompanyQuery,
  search: string,
  hits: WelovedevCompanyHit[],
  seen: Set<string>,
): Promise<void> {
  for (let page = 0; page < query.max_pages; page++) {
    const payload = await fetchApi(buildCompanyQuery(query, search, page))
    const current = pageOf(payload)
    for (const hit of current.hits) {
      const id = hitId(hit)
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

function hitId(hit: WelovedevCompanyHit): string {
  const record = hit as { objectID?: string }
  return record.objectID ?? hit.seoAlias ?? hit.description?.url ?? JSON.stringify(hit)
}
