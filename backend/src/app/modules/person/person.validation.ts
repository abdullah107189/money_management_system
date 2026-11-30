import { z } from 'zod';
import { objectIdSchema } from '../user/user.validation';

export const createPersonSchema = z.object({
  name: z.string().trim().min(1, 'Person name is required').max(100),
  phone: z.string().trim().max(30).optional(),
  note: z.string().trim().max(500).optional(),
});

export const updatePersonSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const settlePersonSchema = z.object({
  accountId: objectIdSchema,
  amount: z.number().finite().positive().optional(),
  feeAmount: z.number().finite().min(0).default(0),
  note: z.string().trim().max(500).optional(),
  txDate: z.coerce.date().optional(),
});

export const debtOffsetSchema = z.object({
  amount: z.number().finite().positive('Offset amount must be greater than 0'),
  counterpartyPersonId: objectIdSchema.optional(),
  direction: z.enum(['reduce_receivable', 'reduce_payable']).optional(),
  note: z.string().trim().max(500).optional(),
  txDate: z.coerce.date().optional(),
});
