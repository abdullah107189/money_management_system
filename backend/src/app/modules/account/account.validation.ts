import { z } from 'zod';
import { ACCOUNT_TYPES } from './account.interface';

export const createAccountSchema = z.object({
  name: z.string().trim().min(1, 'Account name is required').max(80),
  type: z.enum(ACCOUNT_TYPES),
  balance: z.number().finite().default(0),
  currency: z.string().trim().min(1).max(10).default('BDT'),
  color: z.string().trim().min(1).max(30).default('#2563EB'),
});

export const updateAccountSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    type: z.enum(ACCOUNT_TYPES).optional(),
    currency: z.string().trim().min(1).max(10).optional(),
    color: z.string().trim().min(1).max(30).optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const archiveAccountBodySchema = z
  .object({
    isArchived: z.boolean().optional(),
  })
  .optional();

export const adjustAccountBalanceSchema = z
  .object({
    newBalance: z.number().finite().optional(),
    delta: z.number().finite().optional(),
    note: z.string().trim().max(500).optional(),
    txDate: z.coerce.date().optional(),
  })
  .refine(
    (data) => data.newBalance !== undefined || data.delta !== undefined,
    {
      message: 'Either newBalance or delta is required',
    }
  );
