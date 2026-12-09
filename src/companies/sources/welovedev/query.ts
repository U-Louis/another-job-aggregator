import type { FetchParams } from "../../../types/fetch.ts"
import type { WelovedevCompanyQuery } from "./schema.ts"

export const WELOVEDEV_ALGOLIA_APP_ID = "HR7JS990NA"
export const WELOVEDEV_ALGOLIA_API_KEY = "c95298b1c8cbcb9ed34e939bc085af97"
export const WELOVEDEV_COMPANIES_INDEX = "public_companies"
export const WELOVEDEV_ORIGIN = "https://welovedevs.com"

export function searchQueries(query: WelovedevCompanyQuery): string[] {
  if (query.queries !== undefined && query.queries.length > 0) {
    return query.queries
  }
  return [query.query ?? ""]
}

export function buildCompanySearchBody(
  query: WelovedevCompanyQuery,
  search: string,
  page: number,
): string {
  return JSON.stringify({
    query: search,
    hitsPerPage: query.hits_per_page,
    page,
    attributesToRetrieve: ["*"],
  })
}

export function buildCompanyQuery(
  query: WelovedevCompanyQuery,
  search: string,
  page: number,
): FetchParams {
  return {
    url: `https://${WELOVEDEV_ALGOLIA_APP_ID.toLowerCase()}-dsn.algolia.net/1/indexes/${WELOVEDEV_COMPANIES_INDEX}/query`,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-algolia-application-id": WELOVEDEV_ALGOLIA_APP_ID,
      "x-algolia-api-key": WELOVEDEV_ALGOLIA_API_KEY,
      Origin: WELOVEDEV_ORIGIN,
      Referer: `${WELOVEDEV_ORIGIN}/app/companies`,
    },
    body: buildCompanySearchBody(query, search, page),
  }
}
