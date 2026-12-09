# Architecture

Small daily ETL: TypeScript core, GitHub Actions scheduler, Notion DB as kanban feed.  
~10–12 sources, in-memory pipeline, no intermediate storage.

## Data flow

```mermaid
flowchart LR
  QueryConfig[QueryConfig] --> QueryBuilder[QueryBuilderService]
  QueryBuilder --> PreAdapt[PreFetchAdapters]
  PreAdapt --> FetchService[FetchService]
  FetchService --> RSS[RSS]
  FetchService --> API[API]
  FetchService --> XHR[XHR]
  FetchService --> ExtScraper[ExternalScraper]
  RSS --> PostAdapt[PostFetchAdapters]
  API --> PostAdapt
  XHR --> PostAdapt
  ExtScraper --> PostAdapt
  PostAdapt --> Filter[ForbiddenFilter]
  Filter --> Dedup[DedupService]
  Dedup --> Notion[NotionDB]
  Notion --> Kanban[KanbanDisplay]
```

### Pipeline stages

1. **Query Builder** — load conf, Zod-validate, pick enabled sources (`load-config.ts` + CLI).
2. **Pre-fetch adapters** (per provider) — conf query → fetch params (URL, headers, body).
3. **Fetch Service** (per type) — HTTP dispatch with retries, timeouts; `Promise.allSettled` per source.
4. **Post-fetch adapters** (per provider) — raw payload → `JobOffer[]`.
5. **Forbidden filter** — drop offers whose title matches any conf `forbiddenStrings`.
6. **Dedup** — merge by `dedupKey` within the run.
7. **Description truncate** — hard-slice descriptions via `truncate.ts` (`processOffers()` in `pipeline.ts`).
8. **Notion sync** — upsert by `dedupKey`; skipped when there are no offers to write.

**Routing rule:** type-level fetch mechanics (`sources/api/fetch.ts`), provider-level adapters (`sources/api/<provider>/`). Registry maps conf `provider` → adapter folder.

**Adapter contract:** each provider folder exports `buildQuery(confQuery) → FetchParams` and `adapt(rawPayload) → JobOffer[]`, plus a co-located Zod schema for conf query validation. Adapters must normalize `publishedAt` to ISO 8601 (`YYYY-MM-DDTHH:mm:ssZ`).

## Source types

| Type | Role |
|------|------|
| RSS | Atom/JSON feeds |
| API | Public REST APIs |
| XHR | Hidden frontend APIs |
| External scraper | Output from an external scraping service |

No direct scraping, no inbound email parsing.

### v1 provider: Adzuna

First end-to-end source: [Adzuna API](https://developer.adzuna.com/) (`provider: adzuna`, country `fr`).

- Auth: `app_id` + `app_key` (GitHub Secrets `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`).
- Fetch: up to 3 pages at `results_per_page` 50 (API max); override with `query.max_pages`.
- Conf query fields: `country`, `what`, `what_or`, `where`, `what_exclude`. Space-separated terms: `what` ANDs them, `what_or` ORs them, `what_exclude` excludes any.
- Adapt mapping:
  - `url` ← `redirect_url` (as-is)
  - `location` ← `location.display_name`
  - `publishedAt` ← `created`, normalized to ISO 8601
  - `remote` ← always `"unknown"`
  - `salary` ← `"min - max CUR"` when both bounds present; `"min+ CUR"` when only min; `""` otherwise
  - `description` ← strip HTML tags, decode entities → plain text (truncated in pipeline before Notion)
  - `company` ← `company.display_name`, or `unknown (#####)` where `#####` is the first 5 decimal digits of a hash of `url` (zero-padded)

## Data model

```typescript
type RemotePolicy = "onsite" | "hybrid" | "remote" | "unknown"

interface JobOffer {
  dedupKey: string     // normalize(title) | normalize(company) — dedup + Notion upsert
  title: string
  company: string
  url: string
  location: string
  remote: RemotePolicy
  salary: string
  description: string  // truncated to 1900 chars + "…" before Notion
  publishedAt: string  // ISO 8601, no Date objects in pipeline
  source: string       // profile label, e.g. "adzuna-remote" — provenance only
}
```

### Identity

| Field | Purpose |
|-------|---------|
| `dedupKey` | `normalize(title) \| normalize(company)`. In-run dedup + cross-run Notion upsert. `source` is not part of the key — same job from different profiles or providers collapses to one row. |
| `source` | Conf profile label (`adzuna-remote`, …). Metadata / Notion Source property only. |

**`normalize()`** (shared by title and company): lowercase, trim, collapse internal whitespace, strip punctuation.

Dedup collision within a run: keep first winner (stable by source order in conf).

## Config

One self-contained YAML file per query profile, under `configs/search/`. Multiple conf files → single `aggregate.yml` workflow with a matrix; all write to the **same** Notion DB. Agent settings live under `configs/agents/`.

```yaml
forbiddenStringsFrom: shared-forbidden-strings.yaml
forbiddenStrings:
  - extra-profile-term

sources:
  - id: adzuna-remote
    type: api
    provider: adzuna
    enabled: true
    query:
      country: fr
      what: typescript
      where: paris
      what_exclude: intern
```

- `forbiddenStringsFrom` — optional path to a shared YAML file (relative to the profile conf). Its `forbiddenStrings` are merged first; profile `forbiddenStrings` are appended on top (deduped).
- `forbiddenStrings` — optional, default `[]`. Case-insensitive substring match on **title**; silent drop, not an error.
- `query.what_or` — optional Adzuna search param (OR at API level). When present, post-fetch filter also requires at least one term in **title or description**.
- `provider` — selects adapter folder under `sources/<type>/` (e.g. `adzuna` → `sources/api/adzuna/`).
- `id` — profile label; becomes `JobOffer.source`. One source entry per conf file in v1.
- Secrets: copy `.env.example` → `.env.local` locally (`NOTION_TOKEN`, `NOTION_DATABASE_ID`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, optional `CURSOR_API_KEY`, plus per-provider keys as needed). In GitHub Actions, paste the filled-in file into the `ENVLOCAL` repository secret; the workflow writes it to `.env.local` before each run.

## Notion

- One database, all jobs.
- Properties: Title, Company, URL, Location, Remote (select), Salary, Description (truncated), PublishedAt (text), Source, DedupKey (upsert key).
- On run: full DB query to load `dedupKey → pageId` map (no GHA cache in v1).
- Sequential writes; application-level retry on 429 / rate-limited and 5xx responses (same backoff as fetch — 3 retries, exponential).
- Pages with Status `archived` whose `created_time` is more than 30 days ago are trashed by the `cleanup` job (`archived: true` moves the page to trash). Interesting, selected, and unset pages stay.
- New pages can be auto-archived after create (see Review). Status is not written on update.

## Review

Source jobs only sync Notion. Each one writes `review-created.json` (the pages that job created) and uploads it. The `review` job at the end of `aggregate.yml` downloads those files and screens every new page. Updated pages are left alone. `cleanup` runs at the same time and does not read those artifacts.

`configs/agents/review-rules.yaml` holds the rules. Each new card goes to a Cursor cloud agent: `grok-4.7`, effort `medium`, fast `false`, no repository, and no pull request. Each rule has an `id`, a `reason` (when to archive), and a `comment` (posted verbatim). The model picks at most one rule id. A match posts that comment, then sets Status to `archived`. No match leaves Status empty, so the card stays in the review queue. The model does not write the comment.

Cards are reviewed one at a time with a 5 s pause between them, and the model catalog is fetched once per run. Each cloud agent is archived after its reply, so finished agents do not count toward the simultaneous-agent cap.

`CURSOR_API_KEY` lives in `.env.local` / the `ENVLOCAL` secret. An empty key or an empty `rules` list skips the call. A retryable Cursor network error (`isRetryable`, or `Network request failed` from a send that never stored its local `bc-` id) is retried 3 times with exponential backoff in the same run. Archiving an id the server does not have is ignored. A card that still fails leaves Status empty, is logged on the `review` job, and is not retried on a later run.

Search profiles live under `configs/search/`. The workflow matrix lists that folder only.

## Error handling

- Per-source errors collected in memory; pipeline continues.
- Error log path defaults to `errors.log`; override with optional `ERROR_LOG_PATH` env var.
- GHA uploads error log artifact **only when non-empty**.
- Exit code 1 only if **all** sources failed or Notion sync failed; partial success is OK.

## Fetch defaults

- 3 retries with exponential backoff.
- 30s timeout per request.

## Repo layout

```
src/
  cli/run.ts
  cli/cleanup-stale.ts   # trash archived Notion pages older than 30 days
  cli/test-payload.ts    # local raw payload capture → fixture
  core/
    notion-cleanup.ts    # deleteStalePages()
    load-config.ts       # YAML conf load + Zod validate (query-builder stage)
    normalize.ts         # normalize(), makeDedupKey()
    filter.ts
    dedup.ts
    truncate.ts          # description hard-slice before Notion
    fetch-service.ts     # phase 2+
    notion-sync.ts       # phase 5+
    error-log.ts         # phase 5+
  test/
    job-offer-fixture.ts # shared test factory
  types/
    config.ts
    job-offer.ts
  sources/
    registry.ts
    api/
      fetch.ts
      adzuna/
        schema.ts         # Zod query schema
        query.ts          # buildQuery
        adapt.ts
    rss/ ...
    xhr/ ...
    external-scraper/ ...
configs/
  search/                       # one YAML per query profile
    shared-forbidden-strings.yaml
    adzuna.yaml
    adzuna-remote.yaml
    remotive.yaml
    remotive-remote.yaml
  agents/
    review-rules.yaml           # archive reasons
payloads/                 # gitignored captured API responses
.github/workflows/
  aggregate.yml
```

## GitHub Actions

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `aggregate.yml` | Cron `0 7 * * *` with `timezone: "Europe/Paris"` + `workflow_dispatch` | Matrix over `configs/search/*.yaml`, then `review` and `cleanup` in parallel |

Matrix jobs run **sequentially** (`max-parallel: 1`) so each job sees prior upserts and avoids duplicate Notion rows from concurrent writes. `review` and `cleanup` both wait for that matrix, then run at the same time.

Caching: npm (`setup-node`).

## Tooling

- ESM (`"type": "module"`).
- Tests: `node:test` + `tsx` — hand-run, no CI gate.
- Payload capture: `npm run test-payload -- --conf configs/search/<profile>.yaml` → `payloads/<profile>.json` (gitignored, local CLI, not a GHA workflow).

## Out of scope

- Persisted JSON dumps of fetched offers. The company module is a separate local tool and stores sightings and companies under `data/companies/` (gitignored). It does not write through the job pipeline.
- CI test gate (tests exist, run manually)
- `test-payload.yml` GHA workflow
