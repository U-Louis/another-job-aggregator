import assert from "node:assert/strict"
import { test } from "node:test"
import {
  FETCH_BACKOFF_BASE_MS,
  FETCH_MAX_RETRIES,
} from "../types/fetch.ts"
import {
  cachedGrokMedium,
  completeCursorReview,
  isMissingCursorAgent,
  selectGrokMedium,
  withCursorRetry,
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

test("withCursorRetry retries a retryable Cursor error with fetch backoff", async () => {
  const pauses: number[] = []
  let attempts = 0
  const value = await withCursorRetry(
    async () => {
      attempts += 1
      if (attempts < 3) {
        throw Object.assign(new Error("socket hang up"), { isRetryable: true })
      }
      return "ok"
    },
    {
      pause: async (ms) => {
        pauses.push(ms)
      },
      onRetry: () => {},
    },
  )

  assert.equal(value, "ok")
  assert.equal(attempts, 3)
  assert.deepEqual(pauses, [FETCH_BACKOFF_BASE_MS, FETCH_BACKOFF_BASE_MS * 2])
})

test("withCursorRetry retries a bare Network request failed error", async () => {
  let attempts = 0
  const value = await withCursorRetry(
    async () => {
      attempts += 1
      if (attempts === 1) {
        throw new Error("Network request failed")
      }
      return "ok"
    },
    { pause: async () => {}, onRetry: () => {} },
  )

  assert.equal(value, "ok")
  assert.equal(attempts, 2)
})

test("withCursorRetry does not retry a finished run failure", async () => {
  let attempts = 0
  await assert.rejects(
    () =>
      withCursorRetry(
        async () => {
          attempts += 1
          throw new Error("Cursor review run error")
        },
        { pause: async () => {}, onRetry: () => {} },
      ),
    /Cursor review run error/,
  )
  assert.equal(attempts, 1)
})

test("withCursorRetry stops after the fetch retry budget", async () => {
  let attempts = 0
  await assert.rejects(
    () =>
      withCursorRetry(
        async () => {
          attempts += 1
          throw new Error("Network request failed")
        },
        { pause: async () => {}, onRetry: () => {} },
      ),
    /Network request failed/,
  )
  assert.equal(attempts, FETCH_MAX_RETRIES + 1)
})

test("isMissingCursorAgent matches an archive 404 and ignores other errors", () => {
  const missing = Object.assign(new Error("[agent_not_found] Agent not found"), {
    code: "agent_not_found",
  })
  assert.equal(isMissingCursorAgent(missing), true)
  assert.equal(isMissingCursorAgent(new Error("[agent_not_found] Agent not found")), true)
  assert.equal(isMissingCursorAgent(new Error("Network request failed")), false)
})
