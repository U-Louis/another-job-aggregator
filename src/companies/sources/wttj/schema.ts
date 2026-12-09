import { z } from "zod"

export const wttjCompanyQuerySchema = z.object({
  query: z.string().optional(),
  queries: z.array(z.string()).optional(),
  hits_per_page: z.number().int().positive().max(100).default(30),
  max_pages: z.number().int().positive().max(20).default(1),
  country_code: z.string().default("FR"),
})

export type WttjCompanyQuery = z.infer<typeof wttjCompanyQuerySchema>

const toolSchema = z
  .object({
    name: z.string().optional(),
  })
  .passthrough()

const officeSchema = z
  .object({
    city: z.string().optional(),
    state: z.string().optional(),
    district: z.string().optional(),
    country_code: z.string().optional(),
  })
  .passthrough()

export const wttjCompanyHitSchema = z
  .object({
    name: z.string().optional(),
    slug: z.string().optional(),
    profile_type: z.string().optional(),
    accepts_spontaneous_application: z.boolean().nullish(),
    nb_employees: z.number().optional(),
    size: z
      .object({
        fr: z.string().optional(),
      })
      .passthrough()
      .optional(),
    tools: z.array(toolSchema).optional(),
    offices: z.array(officeSchema).optional(),
    media_website_url: z.string().nullable().optional(),
  })
  .passthrough()

export type WttjCompanyHit = z.infer<typeof wttjCompanyHitSchema>

export const wttjCompanyPayloadSchema = z.object({
  hits: z.array(z.unknown()).default([]),
})
