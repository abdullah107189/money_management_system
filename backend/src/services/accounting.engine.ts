import mongoose from 'mongoose';
import { Account } from '../models/Account';
import { Person } from '../models/Person';
import { IPaymentDetails, TransactionType } from '../models/Transaction';
import { AppError } from '../utils/AppError';

export interface TransactionEffectInput {
  txType: TransactionType;
  amount: number;
  feeAmount: number;
  accountId?: mongoose.Types.ObjectId | string | null;
  toAccountId?: mongoose.Types.ObjectId | string | null;
  personId?: mongoose.Types.ObjectId | string | null;
  paymentDetails?: IPaymentDetails;
}

export interface ComputedEffects {
  accountId?: string;
  accountDelta: number;
  toAccountId?: string;
  toAccountDelta: number;
  personId?: string;
  personDelta: number;
}

const getExtraDirection = (paymentDetails?: IPaymentDetails): string | undefined => {
  const direction = paymentDetails?.extraMeta?.direction;
  return typeof direction === 'string' ? direction : undefined;
};

export const computeTransactionEffects = (
  tx: TransactionEffectInput
): ComputedEffects => {
  const accountId = tx.accountId ? tx.accountId.toString() : undefined;
  const toAccountId = tx.toAccountId ? tx.toAccountId.toString() : undefined;
  const personId = tx.personId ? tx.personId.toString() : undefined;
  const direction = getExtraDirection(tx.paymentDetails);
  const amount = tx.amount;
  const feeAmount = tx.feeAmount || 0;

  let accountDelta = 0;
  let toAccountDelta = 0;
  let personDelta = 0;

  switch (tx.txType) {
    case 'expense':
    case 'recharge':
    case 'subscription':
    case 'fee':
    case 'split_bill': {
      accountDelta = -(amount + feeAmount);
      break;
    }
    case 'income':
    case 'refund': {
      accountDelta = amount - feeAmount;
      break;
    }
    case 'deposit': {
      if (direction === 'return' || direction === 'in') {
        accountDelta = amount - feeAmount;
        if (personId) {
          personDelta = -amount;
        }
      } else {
        accountDelta = -(amount + feeAmount);
        if (personId) {
          personDelta = amount;
        }
      }
      break;
    }
    case 'transfer': {
      accountDelta = -(amount + feeAmount);
      toAccountDelta = amount;
      break;
    }
    case 'lend': {
      accountDelta = -(amount + feeAmount);
      personDelta = amount;
      break;
    }
    case 'baki_give': {
      if (accountId) {
        accountDelta = -(amount + feeAmount);
      }
      personDelta = amount;
      break;
    }
    case 'borrow': {
      accountDelta = amount - feeAmount;
      personDelta = -amount;
      break;
    }
    case 'baki_take': {
      if (accountId) {
        accountDelta = amount - feeAmount;
      }
      personDelta = -amount;
      break;
    }
    case 'repayment_in': {
      accountDelta = amount - feeAmount;
      personDelta = -amount;
      break;
    }
    case 'repayment_out': {
      accountDelta = -(amount + feeAmount);
      personDelta = amount;
      break;
    }
    case 'debt_offset': {
      personDelta = direction === 'reduce_payable' ? amount : -amount;
      break;
    }
    case 'bad_debt': {
      personDelta = direction === 'payable_writeoff' ? amount : -amount;
      break;
    }
    case 'balance_adjustment': {
      accountDelta = direction === 'decrease' ? -amount : amount;
      break;
    }
  }

  return {
    accountId,
    accountDelta,
    toAccountId,
    toAccountDelta,
    personId,
    personDelta,
  };
};

export const applyTransactionEffects = async (
  userId: string,
  effects: ComputedEffects,
  multiplier: 1 | -1
): Promise<void> => {
  const operations: Promise<unknown>[] = [];

  if (effects.accountId && effects.accountDelta !== 0) {
    operations.push(
      Account.findOneAndUpdate(
        { _id: effects.accountId, userId },
        { $inc: { balance: effects.accountDelta * multiplier } }
      ).then((updated) => {
        if (!updated) {
          throw new AppError('Account not found while updating balance', 404);
        }
      })
    );
  }

  if (effects.toAccountId && effects.toAccountDelta !== 0) {
    operations.push(
      Account.findOneAndUpdate(
        { _id: effects.toAccountId, userId },
        { $inc: { balance: effects.toAccountDelta * multiplier } }
      ).then((updated) => {
        if (!updated) {
          throw new AppError(
            'Destination account not found while updating balance',
            404
          );
        }
      })
    );
  }

  if (effects.personId && effects.personDelta !== 0) {
    operations.push(
      Person.findOneAndUpdate(
        { _id: effects.personId, userId },
        { $inc: { netBalance: effects.personDelta * multiplier } }
      ).then((updated) => {
        if (!updated) {
          throw new AppError('Person not found while updating balance', 404);
        }
      })
    );
  }

  await Promise.all(operations);
};

export const validateTransactionRequirements = (
  tx: TransactionEffectInput
): void => {
  if (tx.txType !== 'balance_adjustment' && tx.amount <= 0) {
    throw new AppError('Transaction amount must be greater than 0', 400);
  }

  const requiresAccount: TransactionType[] = [
    'expense',
    'income',
    'transfer',
    'lend',
    'borrow',
    'repayment_in',
    'repayment_out',
    'split_bill',
    'recharge',
    'subscription',
    'refund',
    'deposit',
    'fee',
    'balance_adjustment',
  ];

  if (requiresAccount.includes(tx.txType) && !tx.accountId) {
    throw new AppError(`accountId is required for ${tx.txType}`, 400);
  }

  if (tx.txType === 'transfer') {
    if (!tx.toAccountId) {
      throw new AppError('toAccountId is required for transfer', 400);
    }
    if (tx.accountId && tx.accountId.toString() === tx.toAccountId.toString()) {
      throw new AppError('Source and destination accounts must be different', 400);
    }
  }

  const requiresPerson: TransactionType[] = [
    'lend',
    'borrow',
    'baki_give',
    'baki_take',
    'repayment_in',
    'repayment_out',
    'debt_offset',
    'bad_debt',
  ];

  if (requiresPerson.includes(tx.txType) && !tx.personId) {
    throw new AppError(`personId is required for ${tx.txType}`, 400);
  }
};

