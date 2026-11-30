import { model, Schema } from 'mongoose';
import {
  IPaymentDetails,
  ITransaction,
  TRANSACTION_TYPES,
} from './transaction.interface';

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
    versionKey: false,
  }
);

transactionSchema.index({ userId: 1, txDate: -1 });

const Transaction = model<ITransaction>('Transaction', transactionSchema);
export default Transaction;
