import { model, Schema } from 'mongoose';
import { TRANSACTION_TYPES } from '../transaction/transaction.interface';
import { IRecurringPlan, RECURRING_FREQUENCIES } from './recurring.interface';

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
    versionKey: false,
  }
);

const RecurringPlan = model<IRecurringPlan>(
  'RecurringPlan',
  recurringPlanSchema
);
export default RecurringPlan;
