import { z } from "zod"

export const stackKindSchema = z.enum(["declared", "hiring", "inferred"])
export type StackKind = z.infer<typeof stackKindSchema>

export const companyKindSchema = z.enum(["product", "agency", "unknown"])
export type CompanyKind = z.infer<typeof companyKindSchema>

export const spontaneeSchema = z.enum(["yes", "no", "unknown"])
export type Spontanee = z.infer<typeof spontaneeSchema>

export const laneSchema = z.enum(["normandy", "remote-fr", "out"])
export type Lane = z.infer<typeof laneSchema>

export const companyStatusSchema = z.enum([
  "new",
  "review",
  "shortlist",
  "asked",
  "pass",
])
export type CompanyStatus = z.infer<typeof companyStatusSchema>

export const sightingSchema = z.object({
  source: z.string().min(1),
  url: z.string(),
  name: z.string(),
  domain: z.string().min(1),
  stack: z.array(z.string()),
  stackKind: stackKindSchema,
  location: z.string(),
  remote: z.string(),
  headcount: z.string(),
  kind: companyKindSchema,
  spontanee: spontaneeSchema,
})
export type Sighting = z.infer<typeof sightingSchema>

export const stackEntrySchema = z.object({
  tech: z.string(),
  sources: z.array(z.string()),
  kinds: z.array(stackKindSchema),
})
export type StackEntry = z.infer<typeof stackEntrySchema>

export const companySchema = z.object({
  domain: z.string().min(1),
  names: z.array(z.string()),
  stack: z.array(stackEntrySchema),
  core: z.boolean(),
  lane: laneSchema,
  kind: companyKindSchema,
  headcount: z.string(),
  spontanee: spontaneeSchema,
  pools: z.number().int().nonnegative(),
  status: companyStatusSchema,
})
export type Company = z.infer<typeof companySchema>

export const interestSchema = z.object({
  coreTechs: z.array(z.string()).default([]),
  departments: z.array(z.string()).default([]),
  departmentNames: z.array(z.string()).default([]),
  cities: z.array(z.string()).default([]),
  ignoredStack: z.array(z.string()).default([]),
})
export type Interest = z.infer<typeof interestSchema>
