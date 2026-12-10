import { z } from 'zod'

// Form values are what the inputs hold (mostly strings); each schema turns them into the
// API's body. The backend checks the same rules and answers 422 with field errors (R24).

const WEBSITE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const name = z.string().trim().min(1, 'Enter a name').max(200, 'Use 200 characters or fewer')
const optionalText = z
  .string()
  .trim()
  .transform((v) => v || null)
const link = z.number().int().positive().nullable()

export const organizationSchema = z.object({
  name,
  website: z
    .string()
    .trim()
    .refine((v) => !v || WEBSITE.test(v), 'Enter a website like example.com')
    .transform((v) => v || null),
  industry: optionalText,
  notes: optionalText,
})

export const contactSchema = z.object({
  name,
  email: z
    .string()
    .trim()
    .refine((v) => !v || EMAIL.test(v), 'Enter an email like name@example.com')
    .transform((v) => v || null),
  phone: optionalText,
  job_title: optionalText,
  organization_id: link,
  status: z.enum(['lead', 'qualified', 'customer']),
})

export const dealSchema = z.object({
  name,
  organization_id: link,
  contact_id: link,
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v.replace(/,/g, '')), 'Enter an amount in USD, like 48500 or 19.99')
    .transform((v) => Number(v.replace(/,/g, ''))),
  probability: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 100), 'Enter a whole number from 0 to 100')
    .transform((v) => (v === '' ? null : Number(v))),
  close_date: z
    .string()
    .trim()
    .transform((v) => v || null),
})

export const activitySchema = z.object({
  type: z.enum(['note', 'call', 'email']),
  description: z.string().trim().min(1, 'Describe what happened').max(2000, 'Use 2,000 characters or fewer'),
  occurred_at: z.string().min(1, 'Enter when it happened'),
  follow_up_date: z
    .string()
    .trim()
    .transform((v) => v || null),
})

export type OrganizationForm = z.input<typeof organizationSchema>
export type ContactForm = z.input<typeof contactSchema>
export type DealForm = z.input<typeof dealSchema>
export type ActivityForm = z.input<typeof activitySchema>
