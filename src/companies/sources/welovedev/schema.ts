import { z } from "zod"

export const welovedevCompanyQuerySchema = z.object({
  query: z.string().optional(),
  queries: z.array(z.string()).optional(),
  hits_per_page: z.number().int().positive().max(1000).default(100),
  max_pages: z.number().int().positive().max(50).default(1),
})

export type WelovedevCompanyQuery = z.infer<typeof welovedevCompanyQuerySchema>

const technologySchema = z
  .object({
    name: z.string().nullish(),
  })
  .passthrough()

export const welovedevCompanyHitSchema = z
  .object({
    seoAlias: z.string().nullish(),
    description: z
      .object({
        companyName: z.string().nullish(),
        employeesCount: z.union([z.string(), z.number()]).nullish(),
        url: z.string().nullish(),
        type: z.union([z.number(), z.string()]).nullish(),
        acceptRemote: z.string().nullish(),
      })
      .passthrough()
      .nullish(),
    technicalDetails: z
      .object({
        technologies: z.array(technologySchema).nullish(),
      })
      .passthrough()
      .nullish(),
    superlikeRequirements: z
      .object({
        doNotAccept: z.boolean().nullish(),
      })
      .passthrough()
      .nullish(),
    _geoloc: z
      .array(
        z.object({
          lat: z.coerce.number(),
          lng: z.coerce.number(),
        }),
      )
      .nullish(),
  })
  .passthrough()

export type WelovedevCompanyHit = z.infer<typeof welovedevCompanyHitSchema>

export const welovedevCompanyPayloadSchema = z.union([
  z.object({ hits: z.array(z.unknown()).default([]) }).passthrough(),
  z
    .object({
      results: z.array(
        z.object({ hits: z.array(z.unknown()).optional() }).passthrough(),
      ),
    })
    .passthrough(),
])
