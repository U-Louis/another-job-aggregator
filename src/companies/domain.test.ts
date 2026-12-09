import assert from "node:assert/strict"
import { test } from "node:test"
import { registrableDomain } from "./domain.ts"

test("registrableDomain collapses a subdomain and drops www", () => {
  assert.equal(registrableDomain("https://jobs.acme.fr/careers"), "acme.fr")
  assert.equal(registrableDomain("WWW.Acme.FR"), "acme.fr")
})

test("registrableDomain keeps a multi-label public suffix", () => {
  assert.equal(registrableDomain("https://jobs.acme.co.uk"), "acme.co.uk")
  assert.equal(registrableDomain("acme.gouv.fr"), "acme.gouv.fr")
})

test("registrableDomain rejects a bare name", () => {
  assert.equal(registrableDomain("acme"), undefined)
  assert.equal(registrableDomain(""), undefined)
})
