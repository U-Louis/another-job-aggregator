import assert from "node:assert/strict"
import { test } from "node:test"
import { buildQuery } from "./query.ts"

test("buildQuery requests the Ashby job board API", () => {
  const params = buildQuery({ board: "Ashby" })

  const url = new URL(params.url)
  assert.equal(
    url.origin + url.pathname,
    "https://api.ashbyhq.com/posting-api/job-board/Ashby",
  )
  assert.equal(url.searchParams.get("includeCompensation"), "true")
  assert.equal(params.headers?.Accept, "application/json")
})

test("buildQuery encodes the board name and ignores post-fetch filter fields", () => {
  const params = buildQuery({
    board: "Acme Board",
    what_or: "typescript react",
    what_or_remote: "remote",
    what_exclude_remote: "partiel",
  })
  const url = new URL(params.url)

  assert.equal(
    url.pathname,
    "/posting-api/job-board/Acme%20Board",
  )
  assert.equal(url.searchParams.get("what_or"), null)
  assert.equal(url.searchParams.get("what_or_remote"), null)
  assert.equal(url.searchParams.get("what_exclude_remote"), null)
})

test("buildQuery rejects a blank board", () => {
  assert.throws(() => buildQuery({ board: "   " }))
})
