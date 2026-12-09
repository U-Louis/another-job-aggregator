import type { FetchParams } from "../../../types/fetch.ts"
import type { WttjCompanyQuery } from "./schema.ts"

export const WTTJ_ALGOLIA_APP_ID = "CSEKHVMS53"
export const WTTJ_ALGOLIA_API_KEY = "4bd8f6215d0cc52b26430765769e65a0"
export const WTTJ_COMPANIES_INDEX = "wk_cms_organizations_production"
export const WTTJ_ORIGIN = "https://www.welcometothejungle.com"
export const WTTJ_ORGANIZATION_API = "https://api.welcometothejungle.com/api/v1/organizations"

const ATTRIBUTES = [
  "name",
  "slug",
  "profile_type",
  "accepts_spontaneous_application",
  "nb_employees",
  "size.fr",
  "tools",
  "offices",
]

export function searchQueries(query: WttjCompanyQuery): string[] {
  if (query.queries !== undefined && query.queries.length > 0) {
    return query.queries
  }
  return [query.query ?? ""]
}

export function buildCompanySearchParams(
  query: WttjCompanyQuery,
  search: string,
  page: number,
): string {
  const params = new URLSearchParams()
  params.set("query", search)
  params.set("hitsPerPage", String(query.hits_per_page))
  params.set("page", String(page))
  params.set("filters", "website.reference:wttj_fr")
  params.set("facetFilters", JSON.stringify([[`offices.country_code:${query.country_code}`]]))
  params.set("attributesToRetrieve", JSON.stringify(ATTRIBUTES))
  return params.toString()
}

export function buildCompanyQuery(
  query: WttjCompanyQuery,
  search: string,
  page: number,
): FetchParams {
  return {
    url: `https://${WTTJ_ALGOLIA_APP_ID.toLowerCase()}-dsn.algolia.net/1/indexes/*/queries?search_origin=companies_search_client`,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-algolia-application-id": WTTJ_ALGOLIA_APP_ID,
      "x-algolia-api-key": WTTJ_ALGOLIA_API_KEY,
      Origin: WTTJ_ORIGIN,
      Referer: `${WTTJ_ORIGIN}/`,
    },
    body: JSON.stringify({
      requests: [
        {
          indexName: WTTJ_COMPANIES_INDEX,
          params: buildCompanySearchParams(query, search, page),
        },
      ],
    }),
  }
}

export function organizationUrl(slug: string): string {
  return `${WTTJ_ORGANIZATION_API}/${encodeURIComponent(slug)}`
}
