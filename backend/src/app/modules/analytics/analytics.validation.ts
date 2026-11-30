import { z } from 'zod';

export const analyticsSummaryQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format')
    .optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const categoryTrendQuerySchema = z.object({
  categoryId: z.string().trim().min(1, 'Category ID is required'),
  type: z.enum(['expense', 'income']).default('expense'),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format')
    .optional(),
  months: z.coerce.number().int().min(3).max(12).default(6),
});
