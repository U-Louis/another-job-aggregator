import assert from "node:assert/strict"
import { test } from "node:test"
import {
  cachedGrokMedium,
  completeCursorReview,
  selectGrokMedium,
  type ReviewChatInput,
} from "./cursor.ts"

const input: ReviewChatInput = {
  model: "grok-4.7",
  reasoningEffort: "medium",
  system: "rules",
  user: "Title: Engineer",
  schema: { type: "object" },
}

const catalog = [
  {
    id: "grok-4.7",
    parameters: [
      {
        id: "effort",
        values: [
          { value: "low" },
          { value: "medium" },
          { value: "high" },
          { value: "xhigh" },
        ],
      },
      {
        id: "fast",
        values: [{ value: "false" }, { value: "true" }],
      },
    ],
  },
]

test("selectGrokMedium pins medium effort and standard speed", () => {
  assert.deepEqual(selectGrokMedium(catalog), {
    id: "grok-4.7",
    params: [
      { id: "effort", value: "medium" },
      { id: "fast", value: "false" },
    ],
  })
})

test("selectGrokMedium rejects a catalog that only offers fast", () => {
  assert.throws(
    () =>
      selectGrokMedium([
        {
          id: "grok-4.7",
          parameters: [
            {
              id: "effort",
              values: [{ value: "low" }, { value: "medium" }],
            },
            { id: "fast", values: [{ value: "true" }] },
          ],
        },
      ]),
    /standard speed/,
  )
})

test("cachedGrokMedium lists models once per API key", async () => {
  let lists = 0
  const list = async () => {
    lists += 1
    return catalog
  }

  const first = await cachedGrokMedium("cursor_cache_once", list)
  const second = await cachedGrokMedium("cursor_cache_once", list)

  assert.deepEqual(second, first)
  assert.equal(lists, 1)
})

test("cachedGrokMedium retries after a failed model lookup", async () => {
  await assert.rejects(() =>
    cachedGrokMedium("cursor_cache_retry", async () => {
      throw new Error("get_models rate limited")
    }),
  )

  let lists = 0
  const model = await cachedGrokMedium("cursor_cache_retry", async () => {
    lists += 1
    return catalog
  })

  assert.equal(model.id, "grok-4.7")
  assert.equal(lists, 1)
})

test("completeCursorReview parses a JSON verdict from the Cursor reply", async () => {
  const seen: Array<{ apiKey: string; system: string; user: string }> = []
  const verdict = await completeCursorReview(
    "cursor_test",
    input,
    async (apiKey, system, user) => {
      seen.push({ apiKey, system, user })
      return '```json\n{"ruleId":"internship"}\n```'
    },
  )

  assert.deepEqual(verdict, { ruleId: "internship" })
  assert.deepEqual(seen, [
    { apiKey: "cursor_test", system: "rules", user: "Title: Engineer" },
  ])
})

test("completeCursorReview rejects a reply that is not JSON", async () => {
  await assert.rejects(
    () => completeCursorReview("cursor_test", input, async () => "keep it"),
    /not JSON/,
  )
})
