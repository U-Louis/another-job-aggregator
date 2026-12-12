import { registerAdapter } from "../../registry.ts"
import { adapt } from "./adapt.ts"
import { buildQuery } from "./query.ts"
import { ashbyhqQuerySchema } from "./schema.ts"

export const ashbyhqAdapter = {
  querySchema: ashbyhqQuerySchema,
  buildQuery,
  adapt,
}

registerAdapter("api", "ashbyhq", ashbyhqAdapter)
