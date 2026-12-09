import assert from "node:assert/strict"
import { test } from "node:test"
import { buildCompanyQuery, WTTJ_COMPANIES_INDEX } from "./query.ts"

test("buildCompanyQuery searches the French organizations index", () => {
  const params = buildCompanyQuery(
    { query: "symfony", hits_per_page: 30, max_pages: 1, country_code: "FR" },
    "symfony",
    0,
  )

  assert.match(params.url, /search_origin=companies_search_client/)
  assert.equal(params.method, "POST")

  const body = JSON.parse(String(params.body))
  assert.equal(body.requests[0].indexName, WTTJ_COMPANIES_INDEX)
  const search = new URLSearchParams(body.requests[0].params)
  assert.equal(search.get("query"), "symfony")
  assert.equal(search.get("filters"), "website.reference:wttj_fr")
  assert.match(search.get("facetFilters") ?? "", /offices.country_code:FR/)
})
