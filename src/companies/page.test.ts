import assert from "node:assert/strict"
import { test } from "node:test"
import { pageRows, renderCompanyPage, type PageRow } from "./page.ts"
import type { Company, Sighting } from "./types.ts"

function company(overrides: Partial<Company> = {}): Company {
  return {
    domain: "acme.fr",
    names: ["Acme"],
    stack: [{ tech: "laravel", sources: ["welovedev"], kinds: ["declared"] }],
    core: true,
    lane: "remote-fr",
    kind: "product",
    headcount: "40",
    spontanee: "yes",
    pools: 1,
    status: "new",
    ...overrides,
  }
}

function sighting(overrides: Partial<Sighting> = {}): Sighting {
  return {
    source: "welovedev",
    url: "https://welovedevs.com/app/company/acme",
    name: "Acme",
    domain: "acme.fr",
    stack: ["Laravel"],
    stackKind: "declared",
    location: "France",
    remote: "ALWAYS",
    headcount: "40",
    kind: "product",
    spontanee: "yes",
    ...overrides,
  }
}

test("pageRows prefers office cities over a generic France line", () => {
  const [row] = pageRows(
    [company()],
    [
      sighting(),
      sighting({
        source: "wttj",
        url: "https://www.welcometothejungle.com/fr/companies/acme",
        location: "Caen, Calvados, Normandy, FR | Paris, Paris, Ile-de-France, FR",
        remote: "",
      }),
    ],
  )

  assert.deepEqual(row?.places, ["Caen", "Paris"])
  assert.equal(row?.remote, "Always remote")
  assert.deepEqual(
    row?.links.map((link) => link.source),
    ["welovedev", "wttj"],
  )
})

test("pageRows keeps Normandie when no city is known", () => {
  const [row] = pageRows(
    [company({ lane: "normandy" })],
    [sighting({ location: "Normandie, France", remote: "other" })],
  )

  assert.deepEqual(row?.places, ["Normandie"])
})

test("renderCompanyPage escapes a name that would close the script", () => {
  const row: PageRow = {
    name: "</script><b>nope</b>",
    domain: "acme.fr",
    lane: "normandy",
    kind: "agency",
    headcount: "12",
    spontanee: "no",
    pools: 2,
    status: "shortlist",
    stack: ["php", "laravel"],
    places: ["Caen"],
    remote: "",
    links: [],
  }
  const html = renderCompanyPage({
    rows: [row],
    coreTechs: ["php", "laravel"],
    generatedAt: "2026-11-27",
  })

  assert.equal(html.includes("</script><b>"), false)
  assert.match(html, /\\u003c\/script/)
  assert.match(html, /acme\.fr/)
  assert.match(html, /2026-11-27/)
})
