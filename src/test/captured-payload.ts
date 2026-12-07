import { existsSync, readFileSync } from "node:fs"
import { payloadPath } from "../payload-path.ts"

/** Local `npm run test-payload` capture. Absent on a checkout without that file. */
export function loadCapturedPayload(profile: string): any {
  const path = payloadPath(profile)
  if (!existsSync(path)) {
    return undefined
  }
  return JSON.parse(readFileSync(path, "utf8"))
}

/** Skip reason for node:test when the gitignored capture is not on disk. */
export function missingPayloadSkip(profile: string): string | false {
  const path = payloadPath(profile)
  return existsSync(path) ? false : `missing ${path}`
}
