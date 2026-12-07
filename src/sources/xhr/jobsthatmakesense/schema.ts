import { z } from "zod"

export const jtmsLocaleSchema = z.enum(["fr", "en"])
export const jtmsRemoteFilterSchema = z.enum([
  "full",
  "partial",
  "punctual",
  "no",
  "unknown",
])
export const jtmsSortBySchema = z.enum(["relevance", "date"])
export type JtmsSortBy = z.infer<typeof jtmsSortBySchema>

export const jtmsQuerySchema = z.object({
  query: z.string().optional(),
  locale: jtmsLocaleSchema.default("fr"),
  region: z.string().default("eu"),
  remote: jtmsRemoteFilterSchema.optional(),
  exclude_remote: jtmsRemoteFilterSchema.optional(),
  around_lat: z.number().optional(),
  around_lng: z.number().optional(),
  around_radius: z.number().int().positive().optional(),
  hits_per_page: z.number().int().positive().max(100).optional(),
  max_pages: z.number().int().positive().optional(),
  sort_by: jtmsSortBySchema.optional(),
  what_or: z.string().optional(),
  what_or_remote: z.string().optional(),
  what_exclude_remote: z.string().optional(),
})

export type JtmsQuery = z.infer<typeof jtmsQuerySchema>

function optionalCoercedNumber() {
  return z.preprocess(
    (value) => (value === null ? undefined : value),
    z.coerce.number().optional(),
  )
}

export const jtmsLocationSchema = z.object({
  formattedAddress: z.string().nullish(),
  city: z.string().nullish(),
  country: z.string().nullish(),
})

export const jtmsJobSchema = z.object({
  objectID: z.string(),
  id: z.string().nullish(),
  title: z.string(),
  slug: z.string().nullish(),
  locale: jtmsLocaleSchema.nullish(),
  remote: jtmsRemoteFilterSchema.nullish(),
  projectName: z.string().nullish(),
  projectMission: z.string().nullish(),
  content: z.string().nullish(),
  contentMarkdown: z.string().nullish(),
  profile: z.string().nullish(),
  salaryMin: optionalCoercedNumber(),
  salaryMax: optionalCoercedNumber(),
  salaryCurrency: z.string().nullish(),
  locations: z.array(jtmsLocationSchema.nullable()).nullish(),
  updatedAt: optionalCoercedNumber(),
  createdAt: optionalCoercedNumber(),
})

export const jtmsResponseSchema = z.object({
  hits: z.array(jtmsJobSchema),
})

export type JtmsJob = z.infer<typeof jtmsJobSchema>
