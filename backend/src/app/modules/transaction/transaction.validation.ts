import { z } from 'zod';
import { objectIdSchema } from '../user/user.validation';
import { TRANSACTION_TYPES } from './transaction.interface';

const paymentDetailsSchema = z
  .object({
    method: z.string().trim().max(60).optional(),
    referenceNo: z.string().trim().max(120).optional(),
    merchantOrBiller: z.string().trim().max(120).optional(),
    extraMeta: z.record(z.unknown()).optional(),
  })
  .optional();

const splitItemSchema = z.object({
  personId: objectIdSchema,
  amount: z.number().finite().positive('Split share must be greater than 0'),
  note: z.string().trim().max(300).optional(),
});

export const createTransactionSchema = z.object({
  txType: z.enum(TRANSACTION_TYPES),
  amount: z.number().finite().min(0, 'Amount cannot be negative'),
  feeAmount: z.number().finite().min(0, 'Fee cannot be negative').default(0),
  accountId: objectIdSchema.optional(),
  toAccountId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  personId: objectIdSchema.optional(),
  parentTxId: objectIdSchema.optional(),
  note: z.string().trim().max(1000).optional(),
  txDate: z.coerce.date().default(() => new Date()),
  paymentDetails: paymentDetailsSchema,
  splits: z.array(splitItemSchema).optional(),
  direction: z.string().trim().optional(),
  targetBalance: z.number().finite().optional(),
});

export const updateTransactionSchema = z
  .object({
    txType: z.enum(TRANSACTION_TYPES).optional(),
    amount: z.number().finite().min(0).optional(),
    feeAmount: z.number().finite().min(0).optional(),
    accountId: objectIdSchema.nullable().optional(),
    toAccountId: objectIdSchema.nullable().optional(),
    categoryId: objectIdSchema.nullable().optional(),
    personId: objectIdSchema.nullable().optional(),
    note: z.string().trim().max(1000).optional(),
    txDate: z.coerce.date().optional(),
    paymentDetails: paymentDetailsSchema,
    splits: z.array(splitItemSchema).optional(),
    direction: z.string().trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listTransactionsQuerySchema = z.object({
  type: z.enum(TRANSACTION_TYPES).optional(),
  accountId: objectIdSchema.optional(),
  personId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  search: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const allocateFromExpenseSchema = z
  .object({
    targetKind: z.enum(['category', 'person']),
    categoryId: objectIdSchema.optional(),
    personId: objectIdSchema.optional(),
    quantity: z
      .number()
      .finite()
      .positive('Quantity must be greater than 0')
      .optional(),
    amount: z
      .number()
      .finite()
      .positive('Amount must be greater than 0')
      .optional(),
    totalItemQty: z
      .number()
      .finite()
      .positive('Total item quantity must be greater than 0')
      .optional(),
    itemUnit: z.string().trim().max(24).optional(),
    itemName: z.string().trim().max(80).optional(),
    txDate: z.coerce.date().default(() => new Date()),
    note: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) =>
      data.targetKind === 'category'
        ? Boolean(data.categoryId)
        : Boolean(data.personId),
    {
      message: 'Please select a destination category or person',
    }
  )
  .refine((data) => data.quantity !== undefined || data.amount !== undefined, {
    message: 'Enter a quantity or money amount to allocate',
  });
