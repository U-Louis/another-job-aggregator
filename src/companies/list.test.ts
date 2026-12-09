import assert from "node:assert/strict"
import { test } from "node:test"
import { selectCompanies } from "./list.ts"
import type { Company } from "./types.ts"

function company(overrides: Partial<Company> = {}): Company {
  return {
    domain: "acme.fr",
    names: ["Acme"],
    stack: [
      { tech: "laravel", sources: ["welovedev"], kinds: ["declared"] },
    ],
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

test("selectCompanies keeps core companies in Normandy or remote France", () => {
  const selected = selectCompanies([
    company(),
    company({ domain: "out.com", names: ["Out"], lane: "out" }),
    company({
      domain: "weak.fr",
      names: ["Weak"],
      core: false,
      stack: [{ tech: "laravel", sources: ["theirstack"], kinds: ["inferred"] }],
    }),
  ])

  assert.deepEqual(
    selected.map((item) => item.domain),
    ["acme.fr"],
  )
})

test("selectCompanies filters by tech and lane and sorts by pools", () => {
  const selected = selectCompanies(
    [
      company({ domain: "one.fr", names: ["One"], pools: 1, lane: "normandy" }),
      company({
        domain: "two.fr",
        names: ["Two"],
        pools: 3,
        lane: "normandy",
        stack: [
          { tech: "vue", sources: ["wttj"], kinds: ["declared"] },
          { tech: "laravel", sources: ["welovedev"], kinds: ["declared"] },
        ],
      }),
      company({ domain: "paris.fr", names: ["Paris"], pools: 2 }),
    ],
    { tech: "vue.js", lane: "normandy" },
  )

  assert.deepEqual(
    selected.map((item) => item.domain),
    ["two.fr"],
  )
})
