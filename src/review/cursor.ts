export type ReviewChatInput = {
  model: "grok-4.7"
  reasoningEffort: "medium"
  system: string
  user: string
  schema: Record<string, unknown>
}

export type CatalogModel = {
  id: string
  parameters?: Array<{
    id: string
    values: Array<{ value: string }>
  }>
}

export type ReviewModelSelection = {
  id: "grok-4.7"
  params: Array<{ id: string; value: string }>
}

const JSON_INSTRUCTION =
  'Reply with one JSON object only: {"ruleId":"<id or null>"}. No other text.'

/** grok-4.7 at medium effort and standard speed. Fast is explicitly off. */
export function selectGrokMedium(models: CatalogModel[]): ReviewModelSelection {
  const grok = models.find((model) => model.id === "grok-4.7")
  if (!grok) {
    throw new Error("grok-4.7 is not available for this Cursor API key")
  }

  const effort = grok.parameters?.find(
    (parameter) =>
      parameter.values.some((value) => value.value === "medium") &&
      parameter.values.some((value) => value.value === "low"),
  )
  if (!effort) {
    throw new Error("grok-4.7 has no medium effort for this Cursor API key")
  }

  const fast = grok.parameters?.find((parameter) => parameter.id === "fast")
  if (fast && !fast.values.some((value) => value.value === "false")) {
    throw new Error("grok-4.7 has no standard speed for this Cursor API key")
  }

  return {
    id: "grok-4.7",
    params: [
      { id: effort.id, value: "medium" },
      ...(fast ? [{ id: "fast", value: "false" }] : []),
    ],
  }
}

export function parseReviewReply(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
  const body = (fenced?.[1] ?? trimmed).trim()
  const start = body.indexOf("{")
  const end = body.lastIndexOf("}")
  if (start === -1 || end < start) {
    throw new Error("Cursor review reply was not JSON")
  }
  try {
    return JSON.parse(body.slice(start, end + 1)) as unknown
  } catch {
    throw new Error("Cursor review reply was not JSON")
  }
}

let grokMediumCache: { apiKey: string; model: Promise<ReviewModelSelection> } | undefined

/**
 * Resolve the review model once per API key. Listing models for every card
 * burned through Cursor's get_models cap (30/min). A failed lookup is not kept,
 * so the next card retries it.
 */
export function cachedGrokMedium(
  apiKey: string,
  listModels: () => Promise<CatalogModel[]>,
): Promise<ReviewModelSelection> {
  if (grokMediumCache?.apiKey === apiKey) {
    return grokMediumCache.model
  }
  const model = listModels().then(selectGrokMedium)
  const entry = { apiKey, model }
  grokMediumCache = entry
  model.catch(() => {
    if (grokMediumCache === entry) {
      grokMediumCache = undefined
    }
  })
  return model
}

export async function promptCursor(
  apiKey: string,
  system: string,
  user: string,
): Promise<string> {
  const { Agent, Cursor } = await import("@cursor/sdk")
  const model = await cachedGrokMedium(apiKey, () => Cursor.models.list({ apiKey }))
  // Agent.prompt() only disconnects; the cloud agent stays alive and counts
  // toward the plan's simultaneous-agent cap. Archive it after each reply.
  const agent = await Agent.create({ apiKey, model, cloud: { repos: [] } })
  try {
    const run = await agent.send(`${system}\n\n${JSON_INSTRUCTION}\n\n${user}`)
    const result = await run.wait()
    if (result.status !== "finished" || typeof result.result !== "string") {
      throw new Error(result.error?.message ?? `Cursor review run ${result.status}`)
    }
    return result.result
  } finally {
    await agent[Symbol.asyncDispose]()
    try {
      await Agent.archive(agent.agentId, { apiKey })
    } catch (err) {
      console.warn(
        `Cursor agent ${agent.agentId} was not archived: ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  }
}

export async function completeCursorReview(
  apiKey: string,
  input: ReviewChatInput,
  ask: (apiKey: string, system: string, user: string) => Promise<string> = promptCursor,
): Promise<unknown> {
  return parseReviewReply(await ask(apiKey, input.system, input.user))
}
