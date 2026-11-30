import { z } from 'zod';
import { TRANSACTION_TYPES } from '../transaction/transaction.interface';
import { objectIdSchema } from '../user/user.validation';
import { RECURRING_FREQUENCIES } from './recurring.interface';

export const createRecurringSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  txType: z.enum(TRANSACTION_TYPES),
  amount: z.number().finite().positive('Amount must be greater than 0'),
  accountId: objectIdSchema,
  categoryId: objectIdSchema.optional(),
  frequency: z.enum(RECURRING_FREQUENCIES),
  nextRunDate: z.coerce.date(),
  isActive: z.boolean().default(true),
  parentTxId: objectIdSchema.optional(),
});

export const updateRecurringSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    txType: z.enum(TRANSACTION_TYPES).optional(),
    amount: z.number().finite().positive().optional(),
    accountId: objectIdSchema.optional(),
    categoryId: objectIdSchema.nullable().optional(),
    frequency: z.enum(RECURRING_FREQUENCIES).optional(),
    nextRunDate: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });
