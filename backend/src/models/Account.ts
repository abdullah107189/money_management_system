import mongoose, { Document, Schema } from 'mongoose';

export const ACCOUNT_TYPES = [
  'cash',
  'bank',
  'mobile_banking',
  'credit_card',
  'savings',
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export interface IAccount extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  color: string;
  isArchived: boolean;
  createdAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ACCOUNT_TYPES,
      required: true,
    },
    balance: {
      type: Number,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      required: true,
      default: 'BDT',
      trim: true,
    },
    color: {
      type: String,
      required: true,
      default: '#2563EB',
      trim: true,
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Account = mongoose.model<IAccount>('Account', accountSchema);

