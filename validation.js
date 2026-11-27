import { z } from 'zod';

const MODES = ['Remote', 'Hybrid', 'On-site'];

export const createInternshipSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^INT-\d+$/, 'ID must follow the format INT-101'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  domain: z.string().trim().min(2, 'Domain is required').max(80),
  mode: z.enum(MODES, {
    errorMap: () => ({ message: `Mode must be one of: ${MODES.join(', ')}` }),
  }),
  location: z.string().trim().min(2).max(80).default('Remote'),
  duration_weeks: z.coerce.number().int().min(1).max(52).default(4),
  skills: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  openings: z.coerce.number().int().min(0).max(500).default(1),
  applications_open: z.boolean().default(true),
});

export const updateInternshipSchema = createInternshipSchema
  .omit({ id: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  mode: z.enum(MODES).optional(),
  domain: z.string().trim().min(1).max(80).optional(),
  search: z.string().trim().max(100).optional(),
  open: z
    .enum(['true', 'false', '1', '0'])
    .transform((val) => (val === 'true' || val === '1' ? 1 : 0))
    .optional(),
});

export const createApplicationSchema = z.object({
  internshipId: z
    .string()
    .trim()
    .regex(/^INT-\d+$/, 'Invalid internship ID format'),
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name must be under 100 characters.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(150, 'Email must be under 150 characters.'),
  portfolioUrl: z
    .string()
    .trim()
    .max(300, 'URL must be under 300 characters.')
    .optional()
    .or(z.literal(''))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === 'https:' || parsed.protocol === 'http:';
        } catch {
          return false;
        }
      },
      { message: 'URL must start with https:// or http://.' }
    ),
});

export function formatZodError(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}
