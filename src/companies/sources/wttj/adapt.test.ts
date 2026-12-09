import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { adaptWttjCompanies } from "./adapt.ts"

test("adapt reads the captured Welcome to the Jungle payload", () => {
  const fixture = JSON.parse(readFileSync("payloads/companies/wttj.json", "utf8"))
  const sightings = adaptWttjCompanies(fixture)
  assert.ok(sightings.length > 0)
  assert.ok(sightings.every((sighting) => sighting.source === "wttj"))
  assert.ok(sightings.every((sighting) => sighting.domain.includes(".")))
})

test("adapt maps a Welcome to the Jungle company with a website and offices", () => {
  const sightings = adaptWttjCompanies({
    hits: [
      {
        name: "YESWEHACK",
        slug: "yeswehack",
        profile_type: "standard",
        accepts_spontaneous_application: true,
        size: { fr: "Entre 50 et 250 salariés" },
        media_website_url: "https://www.yeswehack.com",
        tools: [{ name: "PHP" }, { name: "Symfony" }, { name: "JIRA" }],
        offices: [
          { city: "Rouen", state: "Normandy", district: "Seine-Maritime", country_code: "FR" },
          { city: "Singapour", country_code: "SG" },
        ],
      },
      {
        name: "No site",
        slug: "no-site",
        media_website_url: null,
      },
    ],
  })

  assert.equal(sightings.length, 1)
  const sighting = sightings[0]
  assert.ok(sighting)
  assert.equal(sighting.source, "wttj")
  assert.equal(sighting.domain, "yeswehack.com")
  assert.equal(sighting.url, "https://www.welcometothejungle.com/fr/companies/yeswehack")
  assert.deepEqual(sighting.stack, ["PHP", "Symfony", "JIRA"])
  assert.equal(sighting.location, "Rouen, Seine-Maritime, Normandy, FR | Singapour, SG")
  assert.equal(sighting.headcount, "Entre 50 et 250 salariés")
  assert.equal(sighting.spontanee, "yes")
  assert.equal(sighting.kind, "unknown")
  assert.equal(sighting.stackKind, "declared")
})
