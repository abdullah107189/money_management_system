import mongoose from 'mongoose';

export const ACCOUNT_TYPES = [
  'cash',
  'bank',
  'mobile_banking',
  'credit_card',
  'savings',
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export interface IAccount {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  color: string;
  isArchived: boolean;
  createdAt?: Date;
}
