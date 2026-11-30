import mongoose from 'mongoose';

export const TRANSACTION_TYPES = [
  'expense',
  'income',
  'transfer',
  'lend',
  'borrow',
  'baki_give',
  'baki_take',
  'repayment_in',
  'repayment_out',
  'split_bill',
  'recharge',
  'subscription',
  'refund',
  'deposit',
  'fee',
  'debt_offset',
  'bad_debt',
  'balance_adjustment',
  'expense_allocation',
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export interface IPaymentDetails {
  method?: string;
  referenceNo?: string;
  merchantOrBiller?: string;
  extraMeta?: Record<string, unknown>;
}

export interface ITransaction {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  txType: TransactionType;
  amount: number;
  feeAmount: number;
  accountId?: mongoose.Types.ObjectId;
  toAccountId?: mongoose.Types.ObjectId;
  categoryId?: mongoose.Types.ObjectId;
  personId?: mongoose.Types.ObjectId;
  parentTxId?: mongoose.Types.ObjectId;
  note?: string;
  txDate: Date;
  paymentDetails?: IPaymentDetails;
  createdAt?: Date;
}
