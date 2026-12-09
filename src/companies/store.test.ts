import assert from "node:assert/strict"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { importSightings, loadSightings, markStatus } from "./store.ts"
import type { Interest, Sighting } from "./types.ts"

const interest: Interest = {
  coreTechs: ["laravel"],
  departments: ["14"],
  departmentNames: [],
  cities: ["caen"],
  ignoredStack: [],
}

function sighting(overrides: Partial<Sighting> = {}): Sighting {
  return {
    source: "welovedev",
    url: "https://welovedevs.com/app/company/acme",
    name: "Acme",
    domain: "acme.fr",
    stack: ["laravel"],
    stackKind: "declared",
    location: "Caen, France",
    remote: "",
    headcount: "10",
    kind: "product",
    spontanee: "yes",
    ...overrides,
  }
}

test("recompute keeps a marked status and replaces the same sighting", () => {
  const dir = mkdtempSync(join(tmpdir(), "companies-"))
  importSightings(dir, interest, [sighting()])
  markStatus(dir, "acme.fr", "asked")

  const companies = importSightings(dir, interest, [
    sighting({ headcount: "12", name: "Acme SAS" }),
  ])

  assert.equal(loadSightings(dir).length, 1)
  assert.equal(companies[0]?.status, "asked")
  assert.equal(companies[0]?.headcount, "12")
  assert.equal(companies[0]?.names[0], "Acme SAS")
})

test("markStatus rejects an unknown domain", () => {
  const dir = mkdtempSync(join(tmpdir(), "companies-"))
  importSightings(dir, interest, [sighting()])
  assert.throws(() => markStatus(dir, "missing.fr", "pass"), /missing\.fr/)
})
