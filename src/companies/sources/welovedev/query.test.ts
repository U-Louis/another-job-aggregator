import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildCompanyQuery,
  searchQueries,
  WELOVEDEV_COMPANIES_INDEX,
} from "./query.ts"

test("buildCompanyQuery posts to the public_companies index", () => {
  const params = buildCompanyQuery(
    { query: "laravel", hits_per_page: 20, max_pages: 1 },
    "laravel",
    0,
  )

  assert.match(params.url, new RegExp(`/1/indexes/${WELOVEDEV_COMPANIES_INDEX}/query$`))
  assert.equal(params.method, "POST")
  assert.equal(params.headers?.["x-algolia-application-id"], "HR7JS990NA")

  const body = JSON.parse(String(params.body))
  assert.equal(body.query, "laravel")
  assert.equal(body.hitsPerPage, 20)
  assert.equal(body.page, 0)
})

test("searchQueries prefers the queries list", () => {
  assert.deepEqual(
    searchQueries({
      queries: ["laravel", "symfony"],
      hits_per_page: 20,
      max_pages: 1,
    }),
    ["laravel", "symfony"],
  )
})
