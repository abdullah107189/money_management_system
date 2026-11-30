import mongoose, { Document, Schema } from 'mongoose';
import { TRANSACTION_TYPES, TransactionType } from './Transaction';

export const RECURRING_FREQUENCIES = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
] as const;

export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export interface IRecurringPlan extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  txType: TransactionType;
  amount: number;
  accountId: mongoose.Types.ObjectId;
  categoryId?: mongoose.Types.ObjectId;
  frequency: RecurringFrequency;
  nextRunDate: Date;
  isActive: boolean;
  parentTxId?: mongoose.Types.ObjectId;
}

const recurringPlanSchema = new Schema<IRecurringPlan>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    txType: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      required: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
    },
    frequency: {
      type: String,
      enum: RECURRING_FREQUENCIES,
      required: true,
    },
    nextRunDate: {
      type: Date,
      required: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    parentTxId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
    },
  },
  {
    timestamps: false,
  }
);

export const RecurringPlan = mongoose.model<IRecurringPlan>(
  'RecurringPlan',
  recurringPlanSchema
);

