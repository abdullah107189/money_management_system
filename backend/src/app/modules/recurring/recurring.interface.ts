import mongoose from 'mongoose';
import { TransactionType } from '../transaction/transaction.interface';

export const RECURRING_FREQUENCIES = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
] as const;

export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export interface IRecurringPlan {
  _id?: mongoose.Types.ObjectId;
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
