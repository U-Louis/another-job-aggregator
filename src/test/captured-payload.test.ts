import assert from "node:assert/strict"
import { test } from "node:test"
import { loadCapturedPayload, missingPayloadSkip } from "./captured-payload.ts"

test("loadCapturedPayload returns undefined when the capture file is absent", () => {
  assert.equal(loadCapturedPayload("does-not-exist-profile"), undefined)
  assert.equal(
    missingPayloadSkip("does-not-exist-profile"),
    "missing payloads/does-not-exist-profile.json",
  )
})
