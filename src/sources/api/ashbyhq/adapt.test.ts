import assert from "node:assert/strict"
import { test } from "node:test"
import { makeDedupKey } from "../../../core/normalize.ts"
import {
  loadCapturedPayload,
  missingPayloadSkip,
} from "../../../test/captured-payload.ts"
import { adapt, formatSalary, resolveRemote } from "./adapt.ts"
import type { AshbyhqJob } from "./schema.ts"

const fixture = loadCapturedPayload("ashbyhq")

function job(overrides: Partial<AshbyhqJob> = {}): AshbyhqJob {
  return {
    title: "Product Engineer",
    location: "Paris",
    secondaryLocations: [],
    isListed: true,
    isRemote: false,
    workplaceType: "OnSite",
    descriptionHtml: "<p>Build <b>PHP</b></p>",
    descriptionPlain: "Build PHP",
    publishedAt: "2024-03-04T14:29:08.532+00:00",
    jobUrl: "https://jobs.ashbyhq.com/Ashby/7458d4e9-da2e-47bd-98cb-adfda43d42b2",
    applyUrl: "https://jobs.ashbyhq.com/Ashby/7458d4e9-da2e-47bd-98cb-adfda43d42b2/apply",
    compensation: {
      compensationTiers: [
        {
          components: [
            {
              compensationType: "Bonus",
              currencyCode: "EUR",
              minValue: null,
              maxValue: null,
            },
            {
              compensationType: "Salary",
              currencyCode: "EUR",
              minValue: 150000,
              maxValue: 250000,
            },
          ],
        },
      ],
    },
    ...overrides,
  }
}

test("adapt maps fixture jobs to JobOffer fields", { skip: missingPayloadSkip("ashbyhq") }, () => {
  const offers = adapt(fixture)
  const listed = fixture.jobs.filter(
    (entry: AshbyhqJob) =>
      entry.isListed !== false &&
      entry.title.trim().length > 0 &&
      (entry.jobUrl.trim().length > 0 || (entry.applyUrl?.trim().length ?? 0) > 0),
  )

  assert.ok(offers.length > 0)
  assert.equal(offers.length, listed.length)

  const first = fixture.jobs[0] as AshbyhqJob
  const mapped = offers[0]
  assert.ok(mapped)
  assert.equal(mapped.title, first.title.trim())
  assert.equal(mapped.company, "Ashby")
  assert.equal(mapped.url, first.jobUrl)
  assert.equal(mapped.location, first.location)
  assert.equal(mapped.remote, resolveRemote(first))
  assert.equal(mapped.salary, formatSalary(first))
  assert.equal(mapped.description, first.descriptionPlain?.trim())
  assert.equal(mapped.dedupKey, makeDedupKey(first.title.trim(), "Ashby"))
  assert.equal(mapped.source, "")
  assert.equal(mapped.publishedAt, new Date(first.publishedAt).toISOString())
  assert.ok(mapped.publishedAt.endsWith("Z"))
})

test("formatSalary uses the first salary component", () => {
  assert.equal(formatSalary(job()), "150000 - 250000 EUR")
  assert.equal(
    formatSalary(
      job({
        compensation: {
          compensationTiers: [
            {
              components: [
                {
                  compensationType: "Salary",
                  currencyCode: "USD",
                  minValue: 80000,
                  maxValue: null,
                },
              ],
            },
          ],
        },
      }),
    ),
    "80000+ USD",
  )
  assert.equal(
    formatSalary(
      job({
        compensation: {
          compensationTiers: [
            {
              components: [
                {
                  compensationType: "Salary",
                  currencyCode: "EUR",
                  minValue: null,
                  maxValue: 90000,
                },
              ],
            },
          ],
        },
      }),
    ),
    "",
  )
  assert.equal(formatSalary(job({ compensation: null })), "")
})

test("resolveRemote maps workplace type", () => {
  assert.equal(resolveRemote(job({ workplaceType: "Remote", isRemote: true })), "remote")
  assert.equal(resolveRemote(job({ workplaceType: "Hybrid", isRemote: true })), "hybrid")
  assert.equal(resolveRemote(job({ workplaceType: "OnSite", isRemote: false })), "onsite")
  assert.equal(resolveRemote(job({ workplaceType: null, isRemote: true })), "remote")
  assert.equal(resolveRemote(job({ workplaceType: null, isRemote: null })), "unknown")
})

test("adapt reads the company from the job board URL and strips HTML when plain text is empty", () => {
  const offers = adapt({
    jobs: [
      job({
        descriptionPlain: "  ",
        descriptionHtml: "<p>Hello&nbsp;world</p>",
      }),
    ],
  })

  assert.equal(offers[0]?.company, "Ashby")
  assert.equal(offers[0]?.description, "Hello world")
  assert.equal(offers[0]?.publishedAt, "2024-03-04T14:29:08.532Z")
})

test("adapt falls back when the company slug is missing and skips unlisted jobs", () => {
  const offers = adapt({
    jobs: [
      job({
        title: "Hidden",
        isListed: false,
      }),
      job({
        title: "   ",
        jobUrl: "https://example.com/jobs/1",
      }),
      job({
        title: "Engineer",
        location: "  ",
        secondaryLocations: [{ location: "Lyon" }, { location: " " }, { location: "Nantes" }],
        jobUrl: "https://example.com/jobs/2",
        publishedAt: "not-a-date",
        compensation: null,
      }),
    ],
  })

  assert.equal(offers.length, 1)
  assert.equal(offers[0]?.title, "Engineer")
  assert.equal(offers[0]?.location, "Lyon, Nantes")
  assert.match(offers[0]?.company ?? "", /^unknown \(\d{5}\)$/)
  assert.equal(offers[0]?.salary, "")
  assert.equal(offers[0]?.publishedAt, new Date(0).toISOString())
})
