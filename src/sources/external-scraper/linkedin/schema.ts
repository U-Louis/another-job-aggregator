import { z } from "zod"

export const linkedinRemoteSchema = z.enum(["Remote", "On-site", "Hybrid"])
export const linkedinTimeRangeSchema = z.enum([
  "Past 24 hours",
  "Past week",
  "Past month",
])

export const linkedinQuerySchema = z.object({
  keyword: z.string().min(1),
  location: z.string().optional(),
  country: z.string().length(2).optional(),
  remote: linkedinRemoteSchema.optional(),
  time_range: linkedinTimeRangeSchema.optional(),
  job_type: z.string().optional(),
  experience_level: z.string().optional(),
  limit: z.number().int().positive().optional(),
  what_or: z.string().optional(),
  what_or_remote: z.string().optional(),
  what_exclude_remote: z.string().optional(),
})

export type LinkedInQuery = z.infer<typeof linkedinQuerySchema>

export const linkedinBaseSalarySchema = z.object({
  currency: z.string().nullish(),
  min_amount: z.number().nullish(),
  max_amount: z.number().nullish(),
  payment_period: z.string().nullish(),
})

export const linkedinJobSchema = z.object({
  url: z.string(),
  job_title: z.string(),
  company_name: z.string().nullish(),
  job_location: z.string().nullish(),
  job_summary: z.string().nullish(),
  job_posted_date: z.string().nullish(),
  job_base_pay_range: z.string().nullish(),
  base_salary: linkedinBaseSalarySchema.nullish(),
  discovery_input: z
    .object({
      remote: z.string().nullish(),
    })
    .nullish(),
})

export const linkedinResponseSchema = z.array(linkedinJobSchema)

export type LinkedInJob = z.infer<typeof linkedinJobSchema>
