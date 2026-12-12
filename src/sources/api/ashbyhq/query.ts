import type { FetchParams } from "../../../types/fetch.ts"
import { ashbyhqQuerySchema, type AshbyhqQuery } from "./schema.ts"

const ASHBY_JOB_BOARD_URL = "https://api.ashbyhq.com/posting-api/job-board"

export function buildQuery(query: AshbyhqQuery): FetchParams {
  const parsed = ashbyhqQuerySchema.parse(query)
  const board = encodeURIComponent(parsed.board)

  return {
    url: `${ASHBY_JOB_BOARD_URL}/${board}?includeCompensation=true`,
    headers: {
      Accept: "application/json",
    },
  }
}
