import { z } from "zod"

export const ashbyhqQuerySchema = z.object({
  board: z.string().trim().min(1),
  what_or: z.string().optional(),
  what_or_remote: z.string().optional(),
  what_exclude_remote: z.string().optional(),
})

export type AshbyhqQuery = z.infer<typeof ashbyhqQuerySchema>

const ashbyhqSalaryComponentSchema = z.object({
  compensationType: z.string().nullish(),
  currencyCode: z.string().nullish(),
  minValue: z.number().nullish(),
  maxValue: z.number().nullish(),
})

const ashbyhqCompensationTierSchema = z.object({
  components: z.array(ashbyhqSalaryComponentSchema).nullish(),
})

const ashbyhqCompensationSchema = z.object({
  compensationTiers: z.array(ashbyhqCompensationTierSchema).nullish(),
})

const ashbyhqSecondaryLocationSchema = z.object({
  location: z.string().nullish(),
})

export const ashbyhqJobSchema = z.object({
  title: z.string(),
  location: z.string().nullish(),
  secondaryLocations: z.array(ashbyhqSecondaryLocationSchema).nullish(),
  isListed: z.boolean().nullish(),
  isRemote: z.boolean().nullish(),
  workplaceType: z.string().nullish(),
  descriptionHtml: z.string().nullish(),
  descriptionPlain: z.string().nullish(),
  publishedAt: z.string(),
  jobUrl: z.string(),
  applyUrl: z.string().nullish(),
  compensation: ashbyhqCompensationSchema.nullish(),
})

export type AshbyhqJob = z.infer<typeof ashbyhqJobSchema>
export type AshbyhqSalaryComponent = z.infer<typeof ashbyhqSalaryComponentSchema>

export const ashbyhqResponseSchema = z.object({
  jobs: z.array(ashbyhqJobSchema),
})
