import type { Sighting } from "../types.ts"
import { adaptWelovedevCompanies } from "./welovedev/adapt.ts"
import { fetchWelovedevCompanies } from "./welovedev/fetch.ts"
import { adaptWttjCompanies } from "./wttj/adapt.ts"
import { fetchWttjCompanies } from "./wttj/fetch.ts"

export type CompanySource = {
  id: string
  adapt: (payload: unknown) => Sighting[]
  fetchPayload: (query: unknown) => Promise<unknown>
}

export const companySources: Record<string, CompanySource> = {
  welovedev: {
    id: "welovedev",
    adapt: adaptWelovedevCompanies,
    fetchPayload: fetchWelovedevCompanies,
  },
  wttj: {
    id: "wttj",
    adapt: adaptWttjCompanies,
    fetchPayload: fetchWttjCompanies,
  },
}

export function companySource(id: string): CompanySource {
  const source = companySources[id]
  if (source === undefined) {
    const known = Object.keys(companySources).join(", ")
    throw new Error(`Unknown company source ${id}. Known: ${known}`)
  }
  return source
}
