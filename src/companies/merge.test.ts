import assert from "node:assert/strict"
import { test } from "node:test"
import { mergeCompanies } from "./merge.ts"
import type { Interest, Sighting } from "./types.ts"

const interest: Interest = {
  coreTechs: ["php", "laravel", "symfony", "vue", "javascript", "typescript"],
  departments: ["14", "27", "50", "61", "76"],
  departmentNames: ["calvados", "eure", "manche", "orne", "seine-maritime"],
  cities: ["caen", "rouen", "le havre"],
  ignoredStack: ["slack", "salesforce", "mailchimp"],
}

function sighting(overrides: Partial<Sighting> = {}): Sighting {
  return {
    source: "welovedev",
    url: "https://welovedevs.com/app/company/acme",
    name: "Acme",
    domain: "acme.fr",
    stack: ["Laravel"],
    stackKind: "declared",
    location: "Paris, France",
    remote: "",
    headcount: "50",
    kind: "product",
    spontanee: "unknown",
    ...overrides,
  }
}

test("merge keeps one company per domain and prefers a declared name", () => {
  const companies = mergeCompanies(
    [
      sighting({
        source: "theirstack",
        stackKind: "inferred",
        name: "ACME INC",
        headcount: "999",
        stack: ["Laravel"],
      }),
      sighting({ name: "Acme", headcount: "40" }),
    ],
    interest,
  )

  assert.equal(companies.length, 1)
  assert.deepEqual(companies[0]?.names, ["Acme", "ACME INC"])
  assert.equal(companies[0]?.headcount, "40")
  assert.equal(companies[0]?.pools, 2)
})

test("an agency sighting sticks", () => {
  const companies = mergeCompanies(
    [
      sighting({ kind: "product" }),
      sighting({
        source: "wttj",
        url: "https://www.welcometothejungle.com/fr/companies/acme",
        kind: "agency",
      }),
    ],
    interest,
  )

  assert.equal(companies[0]?.kind, "agency")
})

test("inferred stack does not set core", () => {
  const inferred = mergeCompanies(
    [sighting({ stackKind: "inferred", source: "theirstack" })],
    interest,
  )
  assert.equal(inferred[0]?.core, false)

  const declared = mergeCompanies(
    [sighting({ stack: ["Vue.js", "Slack"] })],
    interest,
  )
  assert.equal(declared[0]?.core, true)
  assert.deepEqual(
    declared[0]?.stack.map((entry) => entry.tech),
    ["vue"],
  )
})

test("a US-only remote line does not override a French office", () => {
  const companies = mergeCompanies(
    [
      sighting({ location: "Paris, France", remote: "" }),
      sighting({
        source: "himalayas",
        url: "https://himalayas.app/companies/acme",
        location: "United States",
        remote: "Remote",
      }),
    ],
    interest,
  )

  assert.equal(companies[0]?.lane, "remote-fr")
})

test("a Normandy office wins over a Paris office", () => {
  const companies = mergeCompanies(
    [
      sighting({ location: "Paris, France" }),
      sighting({
        source: "wttj",
        url: "https://www.welcometothejungle.com/fr/companies/acme",
        location: "Caen (14), France",
      }),
    ],
    interest,
  )

  assert.equal(companies[0]?.lane, "normandy")
})

test("WeLoveDevs spontanee wins, and Welcome to the Jungle fills the gap", () => {
  const fromWttj = mergeCompanies(
    [sighting({ source: "wttj", spontanee: "yes" })],
    interest,
  )
  assert.equal(fromWttj[0]?.spontanee, "yes")

  const welovedevWins = mergeCompanies(
    [
      sighting({ spontanee: "no" }),
      sighting({
        source: "wttj",
        url: "https://www.welcometothejungle.com/fr/companies/acme",
        spontanee: "yes",
      }),
    ],
    interest,
  )
  assert.equal(welovedevWins[0]?.spontanee, "no")
})

test("Eure-et-Loir is not treated as the Eure department", () => {
  const companies = mergeCompanies(
    [sighting({ location: "Chartres, Eure-et-Loir, France" })],
    interest,
  )
  assert.equal(companies[0]?.lane, "remote-fr")
})

test("status is kept when the caller passes the previous status", () => {
  const companies = mergeCompanies([sighting()], interest, new Map([["acme.fr", "shortlist"]]))
  assert.equal(companies[0]?.status, "shortlist")
})
