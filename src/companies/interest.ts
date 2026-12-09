import { readFileSync } from "node:fs"
import { parse } from "yaml"
import { ZodError } from "zod"
import { interestSchema, type Interest } from "./types.ts"

export const DEFAULT_INTEREST_PATH = "configs/companies/interest.yaml"

export function loadInterest(path: string = DEFAULT_INTEREST_PATH): Interest {
  let raw: string
  try {
    raw = readFileSync(path, "utf8")
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to read interest config ${path}: ${reason}`)
  }

  let parsed: unknown
  try {
    parsed = parse(raw)
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    throw new Error(`Failed to parse YAML ${path}: ${reason}`)
  }

  try {
    return interestSchema.parse(parsed)
  } catch (err) {
    if (err instanceof ZodError) {
      throw new Error(`Invalid interest config ${path}:\n${err.message}`)
    }
    throw err
  }
}
