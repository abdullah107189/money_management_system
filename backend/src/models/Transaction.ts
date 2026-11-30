import mongoose, { Document, Schema } from 'mongoose';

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
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export interface IPaymentDetails {
  method?: string;
  referenceNo?: string;
  merchantOrBiller?: string;
  extraMeta?: Record<string, unknown>;
}

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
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
  createdAt: Date;
}

const paymentDetailsSchema = new Schema<IPaymentDetails>(
  {
    method: { type: String, trim: true },
    referenceNo: { type: String, trim: true },
    merchantOrBiller: { type: String, trim: true },
    extraMeta: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const transactionSchema = new Schema<ITransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    txType: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    feeAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      index: true,
    },
    toAccountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      index: true,
    },
    personId: {
      type: Schema.Types.ObjectId,
      ref: 'Person',
      index: true,
    },
    parentTxId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
      index: true,
    },
    note: {
      type: String,
      trim: true,
    },
    txDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    paymentDetails: {
      type: paymentDetailsSchema,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

transactionSchema.index({ userId: 1, txDate: -1 });

export const Transaction = mongoose.model<ITransaction>(
  'Transaction',
  transactionSchema
);

