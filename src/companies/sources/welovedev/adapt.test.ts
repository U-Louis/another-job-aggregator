import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { adaptWelovedevCompanies, companyKind, companySpontanee } from "./adapt.ts"

const payload = {
  hits: [
    {
      seoAlias: "web-id",
      description: {
        companyName: "Web^ID",
        employeesCount: "15",
        url: "https://www.web-id.fr",
        type: 7,
        acceptRemote: "NEVER",
      },
      technicalDetails: {
        technologies: [{ name: "Laravel" }, { name: "PHP" }, { name: " Slack " }],
      },
      superlikeRequirements: { doNotAccept: true },
      _geoloc: [{ lat: 49.182863, lng: -0.370679 }],
    },
    {
      seoAlias: "no-site",
      description: { companyName: "Missing", url: "" },
    },
  ],
}

test("adapt maps a captured WeLoveDevs company hit", () => {
  const sightings = adaptWelovedevCompanies(payload)

  assert.equal(sightings.length, 1)
  const sighting = sightings[0]
  assert.ok(sighting)
  assert.equal(sighting.source, "welovedev")
  assert.equal(sighting.domain, "web-id.fr")
  assert.equal(sighting.name, "Web^ID")
  assert.equal(sighting.url, "https://welovedevs.com/app/company/web-id")
  assert.deepEqual(sighting.stack, ["Laravel", "PHP", "Slack"])
  assert.equal(sighting.stackKind, "declared")
  assert.equal(sighting.location, "Normandie, France")
  assert.equal(sighting.kind, "agency")
  assert.equal(sighting.spontanee, "no")
  assert.equal(sighting.headcount, "15")
})

test("adapt reads the captured WeLoveDevs payload", () => {
  const fixture = JSON.parse(
    readFileSync("payloads/companies/welovedev.json", "utf8"),
  )
  const sightings = adaptWelovedevCompanies(fixture)
  assert.ok(sightings.length > 0)
  assert.ok(sightings.every((sighting) => sighting.domain.includes(".")))
  assert.ok(sightings.every((sighting) => sighting.stackKind === "declared"))
})

test("company kind and spontanee follow the WeLoveDevs enums", () => {
  assert.equal(companyKind(2), "product")
  assert.equal(companyKind(5), "product")
  assert.equal(companyKind(3), "agency")
  assert.equal(companyKind(1), "unknown")
  assert.equal(companySpontanee(false), "yes")
  assert.equal(companySpontanee(undefined), "unknown")
})
