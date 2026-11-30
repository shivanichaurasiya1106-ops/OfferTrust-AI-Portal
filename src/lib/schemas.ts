import { z } from 'zod';

/**
 * Zod-style runtime validation schemas for all OfferTrust forms.
 *
 * These run alongside the manual field checks in the components so that every
 * submission is validated both at the boundary (here) and in the UI (inline
 * errors + aria-invalid). Each schema mirrors the Supabase column constraints.
 */

export const fraudReportSchema = z.object({
  reporter_name: z
    .string()
    .min(2, 'Your name must be at least 2 characters')
    .max(200, 'Name is too long (max 200 characters)'),
  reporter_email: z
    .string()
    .min(5, 'Email is required')
    .max(254, 'Email is too long')
    .email('A valid email is required'),
  entity_name: z
    .string()
    .min(2, 'Entity name must be at least 2 characters')
    .max(200, 'Entity name is too long'),
  entity_contact: z
    .string()
    .max(200, 'Contact is too long')
    .optional()
    .or(z.literal('')),
  entity_type: z.enum(['recruiter', 'company', 'domain']),
  fraud_type: z.enum([
    'fake_offer',
    'registration_fee',
    'security_deposit',
    'identity_theft',
    'impersonation',
    'other',
  ]),
  description: z
    .string()
    .min(10, 'Please describe what happened (min 10 characters)')
    .max(4000, 'Description is too long (max 4000 characters)'),
  evidence_links: z
    .string()
    .max(4000, 'Evidence text is too long')
    .optional()
    .or(z.literal('')),
});

export const compensationRecordSchema = z.object({
  role_title: z.string().min(2, 'Role title is required').max(200),
  company_name: z.string().min(2, 'Company name is required').max(200),
  candidate_alias: z.string().min(2, 'Candidate alias is required').max(200),
  ctc_amount: z
    .number({ invalid_type_error: 'Enter a valid positive CTC amount' })
    .positive('Enter a valid positive CTC amount')
    .max(1_000_000_000, 'CTC amount is unrealistically large'),
  base: z.number().nonnegative().optional(),
  bonus: z.number().nonnegative().optional(),
  stocks: z.number().nonnegative().optional(),
  employment_type: z.string().min(2).max(100).default('full-time'),
  location: z.string().max(200).optional().or(z.literal('')),
  verified_by: z.string().max(200).optional().or(z.literal('')),
  consent_shared: z.boolean().default(true),
});

export const offerScanSchema = z.object({
  text: z
    .string()
    .min(30, 'Offer text must be at least 30 characters to scan')
    .max(12000, 'Offer text is too long (max 12,000 characters)'),
});

export type FraudReportInput = z.infer<typeof fraudReportSchema>;
export type CompensationRecordInput = z.infer<typeof compensationRecordSchema>;
export type OfferScanInput = z.infer<typeof offerScanSchema>;

/**
 * Run a schema and return `{ success, errors }` where errors is a flat
 * record of field -> message. Useful for wiring into React form state.
 */
export function validateForm<T>(
  schema: z.ZodType<T>,
  data: unknown,
): { success: true; data: T } | { success: false; errors: Record<string, string> } {
  const result = schema.safeParse(data);
  if (result.success) return { success: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { success: false, errors };
}
