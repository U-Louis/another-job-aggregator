import { z } from "zod"

export const welovedevRemoteFilterSchema = z.enum([
  "fullTime",
  "hybrid",
  "no",
  "regularly",
  "occasionally",
])

export const welovedevQuerySchema = z.object({
  query: z.string().optional(),
  where: z.string().optional(),
  remote: welovedevRemoteFilterSchema.optional(),
  exclude_remote: welovedevRemoteFilterSchema.optional(),
  around_lat: z.number().optional(),
  around_lng: z.number().optional(),
  around_radius: z.number().int().positive().optional(),
  hits_per_page: z.number().int().positive().max(100).optional(),
  what_or: z.string().optional(),
  what_or_remote: z.string().optional(),
  what_exclude_remote: z.string().optional(),
})

export type WelovedevQuery = z.infer<typeof welovedevQuerySchema>

function optionalCoercedNumber() {
  return z.preprocess(
    (value) => (value === null ? undefined : value),
    z.coerce.number().optional(),
  )
}

export const welovedevRemotePolicySchema = z.object({
  frequency: welovedevRemoteFilterSchema.nullish(),
  daysPerWeek: z.number().nullish(),
  needToBeClose: z.boolean().nullish(),
})

export const welovedevSalarySchema = z.object({
  min: z.number().nullish(),
  max: z.number().nullish(),
  maxPerYear: z.number().nullish(),
  currency: z.string().nullish(),
  recurrence: z.string().nullish(),
})

export const welovedevDetailsSchema = z.object({
  remotePolicy: welovedevRemotePolicySchema.nullish(),
  salary: welovedevSalarySchema.nullish(),
})

export const welovedevSmallCompanySchema = z.object({
  companyName: z.string().nullish(),
  seoAlias: z.string().nullish(),
})

export const welovedevJobSchema = z.object({
  objectID: z.string(),
  id: z.string().nullish(),
  title: z.string(),
  seoAlias: z.string(),
  status: z.string().nullish(),
  publishDate: optionalCoercedNumber(),
  createdAt: optionalCoercedNumber(),
  descriptionPreview: z.string().nullish(),
  mdDescription: z.string().nullish(),
  formattedPlaces: z.array(z.string().nullable()).nullish(),
  details: welovedevDetailsSchema.nullish(),
  smallCompany: welovedevSmallCompanySchema.nullish(),
})

export const welovedevSearchResultSchema = z.object({
  hits: z.array(welovedevJobSchema).default([]),
  nbHits: z.number().nullish(),
  page: z.number().nullish(),
})

export const welovedevResponseSchema = z.object({
  results: z.array(welovedevSearchResultSchema),
})

export type WelovedevJob = z.infer<typeof welovedevJobSchema>
