import type { Company, Sighting } from "./types.ts"

export type PageLink = {
  source: string
  url: string
}

export type PageRow = {
  name: string
  domain: string
  lane: Company["lane"]
  kind: Company["kind"]
  headcount: string
  spontanee: Company["spontanee"]
  pools: number
  status: Company["status"]
  stack: string[]
  places: string[]
  remote: string
  links: PageLink[]
}

const SOURCE_ORDER = ["welovedev", "wttj"]
const REMOTE_LABELS: Record<string, string> = {
  ALWAYS: "Always remote",
  REGULARLY: "Often remote",
  OCCASIONALLY: "Sometimes remote",
  NEVER: "On site",
}

function citiesFrom(location: string): string[] {
  if (location === "" || location === "other") {
    return []
  }
  if (location === "France") {
    return ["France"]
  }
  if (location === "Normandie, France") {
    return ["Normandie"]
  }
  return location
    .split("|")
    .map((part) => part.split(",")[0]?.trim() ?? "")
    .filter((city) => city.length > 0)
}

function placesFrom(locations: string[]): string[] {
  const cities: string[] = []
  const seen = new Set<string>()
  let france = false
  let normandie = false
  for (const location of locations) {
    for (const city of citiesFrom(location)) {
      if (city === "France") {
        france = true
        continue
      }
      if (city === "Normandie") {
        normandie = true
        continue
      }
      const key = city.toLocaleLowerCase("fr")
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      cities.push(city)
    }
  }
  if (cities.length > 0) {
    return cities.slice(0, 4)
  }
  if (normandie) {
    return ["Normandie"]
  }
  if (france) {
    return ["France"]
  }
  return []
}

function remoteFrom(values: string[]): string {
  const labels: string[] = []
  const seen = new Set<string>()
  for (const value of values) {
    const label = REMOTE_LABELS[value] ?? value.trim()
    if (label.length === 0 || seen.has(label)) {
      continue
    }
    seen.add(label)
    labels.push(label)
  }
  return labels.join(" · ")
}

function linksFrom(sightings: Sighting[]): PageLink[] {
  const byUrl = new Map<string, PageLink>()
  for (const sighting of sightings) {
    if (sighting.url.length === 0 || byUrl.has(sighting.url)) {
      continue
    }
    byUrl.set(sighting.url, { source: sighting.source, url: sighting.url })
  }
  return [...byUrl.values()].sort((a, b) => {
    const aIndex = SOURCE_ORDER.indexOf(a.source)
    const bIndex = SOURCE_ORDER.indexOf(b.source)
    const aRank = aIndex === -1 ? SOURCE_ORDER.length : aIndex
    const bRank = bIndex === -1 ? SOURCE_ORDER.length : bIndex
    return aRank - bRank || a.source.localeCompare(b.source)
  })
}

export function pageRows(companies: Company[], sightings: Sighting[]): PageRow[] {
  const byDomain = new Map<string, Sighting[]>()
  for (const sighting of sightings) {
    const group = byDomain.get(sighting.domain)
    if (group === undefined) {
      byDomain.set(sighting.domain, [sighting])
    } else {
      group.push(sighting)
    }
  }

  return companies.map((company) => {
    const related = byDomain.get(company.domain) ?? []
    return {
      name: company.names[0] ?? company.domain,
      domain: company.domain,
      lane: company.lane,
      kind: company.kind,
      headcount: company.headcount,
      spontanee: company.spontanee,
      pools: company.pools,
      status: company.status,
      stack: company.stack.map((entry) => entry.tech),
      places: placesFrom(related.map((item) => item.location)),
      remote: remoteFrom(related.map((item) => item.remote)),
      links: linksFrom(related),
    }
  })
}

export function renderCompanyPage(input: {
  rows: PageRow[]
  coreTechs: string[]
  generatedAt: string
}): string {
  const payload = JSON.stringify({
    generatedAt: input.generatedAt,
    coreTechs: input.coreTechs,
    rows: input.rows,
  }).replace(/</g, "\\u003c")

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Companies</title>
<style>
  :root {
    color-scheme: light;
    --bg: #f3efe6;
    --paper: #fbfaf6;
    --ink: #1c1915;
    --muted: #6e675e;
    --line: #e4ddd0;
    --chip: #efeae1;
    --accent: #8c3a2f;
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; }
  body {
    margin: 0;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    color: var(--ink);
    font: 14px/1.45 "Segoe UI", "Helvetica Neue", sans-serif;
  }
  header, .toolbar { padding-left: 28px; padding-right: 28px; }
  header { padding-top: 22px; }
  h1 {
    margin: 0;
    font-family: Palatino, "Iowan Old Style", Georgia, serif;
    font-size: 34px;
    font-weight: 500;
    letter-spacing: -0.03em;
  }
  .lede { margin: 4px 0 0; color: var(--muted); }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding-top: 16px;
    padding-bottom: 12px;
  }
  button, input, select { font: inherit; color: inherit; }
  button, select, input[type="search"] {
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 7px 12px;
  }
  input[type="search"] { min-width: min(280px, 100%); border-radius: 10px; }
  button { cursor: pointer; }
  button[aria-pressed="true"] {
    background: var(--ink);
    color: var(--paper);
    border-color: var(--ink);
  }
  button.tech[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); }
  button:focus-visible, input:focus-visible, select:focus-visible, a:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .table-wrap { flex: 1; overflow: auto; padding: 0 28px 28px; }
  table { width: 100%; border-collapse: collapse; background: var(--paper); min-width: 880px; }
  th, td { text-align: left; padding: 9px 12px; vertical-align: top; }
  th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--paper);
    border-bottom: 1px solid var(--line);
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
    white-space: nowrap;
  }
  td { border-bottom: 1px solid #eee8dc; }
  tbody tr.normandy td:first-child { box-shadow: inset 3px 0 0 var(--accent); }
  .name { font-weight: 600; }
  .meta, .links { color: var(--muted); font-size: 12px; margin-top: 2px; }
  a { color: inherit; }
  .domain { text-decoration: none; border-bottom: 1px solid var(--line); }
  .links a { margin-right: 8px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .yes { color: var(--accent); font-weight: 600; }
  .tech {
    display: inline-block;
    margin: 0 4px 4px 0;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 12px;
  }
  .more { color: var(--muted); font-size: 12px; }
  .status { font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; }
  .status.pass { color: var(--muted); text-decoration: line-through; }
  .status.shortlist, .status.asked { color: var(--accent); }
  .empty { color: var(--muted); padding: 24px 12px; }
  @media (max-width: 720px) {
    header, .toolbar, .table-wrap { padding-left: 14px; padding-right: 14px; }
    h1 { font-size: 28px; }
  }
</style>
</head>
<body>
<header>
  <h1>Companies</h1>
  <p class="lede" id="lede"></p>
</header>
<div class="toolbar">
  <input id="q" type="search" placeholder="Search name, domain, city, tech" aria-label="Search companies">
  <span id="stats"></span>
  <span id="techs"></span>
  <select id="kind" aria-label="Kind">
    <option value="">Any kind</option>
    <option value="product">Product</option>
    <option value="agency">Agency</option>
    <option value="unknown">Unknown</option>
  </select>
  <select id="status" aria-label="Status">
    <option value="">Any status</option>
    <option value="new">New</option>
    <option value="review">Review</option>
    <option value="shortlist">Shortlist</option>
    <option value="asked">Asked</option>
    <option value="pass">Pass</option>
  </select>
</div>
<div class="table-wrap">
<table>
  <thead>
    <tr>
      <th data-sort="name" scope="col">Company</th>
      <th data-sort="lane" scope="col">Where</th>
      <th data-sort="kind" scope="col">Kind</th>
      <th data-sort="headcount" scope="col">People</th>
      <th data-sort="spontanee" scope="col">Spontanée</th>
      <th data-sort="stack" scope="col">Stack</th>
      <th data-sort="status" scope="col">Status</th>
    </tr>
  </thead>
  <tbody id="rows"></tbody>
</table>
</div>
<script id="companies" type="application/json">${payload}</script>
<script>${CLIENT_SCRIPT}</script>
</body>
</html>
`
}

const CLIENT_SCRIPT = `
const payload = JSON.parse(document.getElementById("companies").textContent)
const rows = payload.rows
const coreTechs = new Set(payload.coreTechs)
const techLabels = {
  php: "PHP",
  laravel: "Laravel",
  symfony: "Symfony",
  vue: "Vue",
  javascript: "JavaScript",
  typescript: "TypeScript",
}
const sourceLabels = { welovedev: "WeLoveDevs", wttj: "Welcome to the Jungle" }
const laneLabels = { normandy: "Normandy", "remote-fr": "France", out: "Out" }
const kindLabels = { product: "Product", agency: "Agency", unknown: "Unknown" }
const statusLabels = { new: "New", review: "Review", shortlist: "Shortlist", asked: "Asked", pass: "Pass" }
const state = { q: "", lane: "", kind: "", status: "", tech: "", spontanee: "", sort: "lane", dir: "asc" }

for (const row of rows) {
  row.search = [
    row.name,
    row.domain,
    laneLabels[row.lane] || "",
    kindLabels[row.kind] || "",
    row.places.join(" "),
    row.stack.join(" "),
    row.remote,
  ].join(" ").toLocaleLowerCase("fr")
}

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function techLabel(tech) {
  return techLabels[tech] || tech
}

function matches(row) {
  if (state.lane && row.lane !== state.lane) return false
  if (state.kind && row.kind !== state.kind) return false
  if (state.status && row.status !== state.status) return false
  if (state.tech && !row.stack.includes(state.tech)) return false
  if (state.spontanee && row.spontanee !== state.spontanee) return false
  if (state.q && !row.search.includes(state.q)) return false
  return true
}

function headcountValue(row) {
  const value = Number(row.headcount)
  if (Number.isFinite(value)) return value
  return state.dir === "asc" ? Infinity : -Infinity
}

function compare(a, b) {
  let diff = 0
  if (state.sort === "lane") {
    const rank = { normandy: 0, "remote-fr": 1, out: 2 }
    diff = (rank[a.lane] ?? 9) - (rank[b.lane] ?? 9)
  } else if (state.sort === "headcount") {
    diff = headcountValue(a) - headcountValue(b)
  } else if (state.sort === "stack") {
    diff = a.stack.length - b.stack.length
  } else {
    diff = String(a[state.sort] ?? "").localeCompare(String(b[state.sort] ?? ""), "fr")
  }
  if (state.dir === "desc") diff = -diff
  if (diff !== 0) return diff
  if (b.pools !== a.pools) return b.pools - a.pools
  return a.name.localeCompare(b.name, "fr")
}

function nameCell(row) {
  const td = el("td")
  td.append(el("div", "name", row.name))
  const links = el("div", "links")
  const site = el("a", "domain", row.domain)
  site.href = "https://" + row.domain
  site.target = "_blank"
  site.rel = "noopener"
  links.append(site)
  for (const link of row.links) {
    const anchor = el("a", "", sourceLabels[link.source] || link.source)
    anchor.href = link.url
    anchor.target = "_blank"
    anchor.rel = "noopener"
    links.append(anchor)
  }
  td.append(links)
  return td
}

function whereCell(row) {
  const td = el("td")
  td.append(el("div", "", laneLabels[row.lane] || row.lane))
  const detail = [row.places.join(", "), row.remote].filter(Boolean).join(" · ")
  if (detail) td.append(el("div", "meta", detail))
  return td
}

function stackCell(row) {
  const td = el("td")
  const core = row.stack.filter((tech) => coreTechs.has(tech))
  const extra = row.stack.length - core.length
  for (const tech of core) td.append(el("span", "tech", techLabel(tech)))
  if (extra > 0) {
    const more = el("span", "more", "+" + extra)
    more.title = row.stack.map(techLabel).join(", ")
    td.append(more)
  }
  return td
}

function render() {
  const visible = rows.filter(matches).sort(compare)
  const body = document.getElementById("rows")
  body.replaceChildren()
  if (visible.length === 0) {
    const tr = document.createElement("tr")
    const td = el("td", "empty", "No companies match.")
    td.colSpan = 7
    tr.append(td)
    body.append(tr)
  } else {
    const fragment = document.createDocumentFragment()
    for (const row of visible) {
      const tr = document.createElement("tr")
      if (row.lane === "normandy") tr.className = "normandy"
      const people = el("td", "num", row.headcount || "—")
      const spontanee = el("td", row.spontanee === "yes" ? "yes" : "", row.spontanee)
      const status = el("td", "status " + row.status, statusLabels[row.status] || row.status)
      tr.append(nameCell(row), whereCell(row), el("td", "", kindLabels[row.kind] || row.kind), people, spontanee, stackCell(row), status)
      fragment.append(tr)
    }
    body.append(fragment)
  }
  const noun = visible.length === 1 ? "company" : "companies"
  document.getElementById("lede").textContent =
    visible.length.toLocaleString("en") + " " + noun + " · " + payload.generatedAt
  for (const header of document.querySelectorAll("th[data-sort]")) {
    header.setAttribute("aria-sort", header.dataset.sort === state.sort ? (state.dir === "asc" ? "ascending" : "descending") : "none")
  }
  for (const button of document.querySelectorAll("#stats button, #techs button")) {
    button.setAttribute("aria-pressed", String(button.dataset.pressed === "true"))
  }
}

function filtersClear() {
  return !state.lane && !state.kind && !state.status && !state.tech && !state.spontanee && !state.q
}

function statButton(label, count, pressed, onClick) {
  const button = el("button", "", label + " " + count.toLocaleString("en"))
  button.type = "button"
  button.dataset.pressed = pressed ? "true" : "false"
  button.addEventListener("click", onClick)
  return button
}

function paintControls() {
  const stats = document.getElementById("stats")
  stats.replaceChildren(
    statButton("All", rows.length, filtersClear(), () => {
      state.lane = ""
      state.kind = ""
      state.status = ""
      state.tech = ""
      state.spontanee = ""
      state.q = ""
      document.getElementById("q").value = ""
      document.getElementById("kind").value = ""
      document.getElementById("status").value = ""
      paintControls()
      render()
    }),
    statButton("Normandy", rows.filter((row) => row.lane === "normandy").length, state.lane === "normandy", () => {
      state.lane = state.lane === "normandy" ? "" : "normandy"
      paintControls()
      render()
    }),
    statButton("France", rows.filter((row) => row.lane === "remote-fr").length, state.lane === "remote-fr", () => {
      state.lane = state.lane === "remote-fr" ? "" : "remote-fr"
      paintControls()
      render()
    }),
    statButton("Spontanée", rows.filter((row) => row.spontanee === "yes").length, state.spontanee === "yes", () => {
      state.spontanee = state.spontanee === "yes" ? "" : "yes"
      paintControls()
      render()
    }),
  )
  const techs = document.getElementById("techs")
  techs.replaceChildren()
  for (const tech of payload.coreTechs) {
    if (!rows.some((row) => row.stack.includes(tech))) continue
    const button = el("button", "tech", techLabel(tech))
    button.type = "button"
    button.dataset.pressed = state.tech === tech ? "true" : "false"
    button.addEventListener("click", () => {
      state.tech = state.tech === tech ? "" : tech
      paintControls()
      render()
    })
    techs.append(button)
  }
}

document.getElementById("q").addEventListener("input", (event) => {
  state.q = event.target.value.trim().toLocaleLowerCase("fr")
  paintControls()
  render()
})
document.getElementById("kind").addEventListener("change", (event) => {
  state.kind = event.target.value
  paintControls()
  render()
})
document.getElementById("status").addEventListener("change", (event) => {
  state.status = event.target.value
  paintControls()
  render()
})
for (const header of document.querySelectorAll("th[data-sort]")) {
  header.addEventListener("click", () => {
    const key = header.dataset.sort
    if (state.sort === key) state.dir = state.dir === "asc" ? "desc" : "asc"
    else {
      state.sort = key
      state.dir = key === "headcount" || key === "stack" ? "desc" : "asc"
    }
    render()
  })
}
paintControls()
render()
`
