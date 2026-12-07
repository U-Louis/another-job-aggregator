import { z } from "zod"

export const adzunaQuerySchema = z.object({
  country: z.string().min(1),
  what: z.string().min(1),
  what_or: z.string().optional(),
  where: z.string().optional(),
  what_exclude: z.string().optional(),
  what_or_remote: z.string().optional(),
  what_exclude_remote: z.string().optional(),
  max_pages: z.number().int().positive().optional(),
})

export type AdzunaQuery = z.infer<typeof adzunaQuerySchema>

export const adzunaJobSchema = z.object({
  title: z.string(),
  redirect_url: z.string(),
  created: z.string(),
  description: z.string(),
  location: z
    .object({
      display_name: z.string().nullish(),
    })
    .nullish(),
  company: z
    .object({
      display_name: z.string().nullish(),
    })
    .nullish(),
  salary_min: z.number().nullish(),
  salary_max: z.number().nullish(),
  salary_currency: z.string().nullish(),
})

export const adzunaResponseSchema = z.object({
  results: z.array(adzunaJobSchema),
})

export type AdzunaJob = z.infer<typeof adzunaJobSchema>
