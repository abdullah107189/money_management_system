import httpStatus from 'http-status-codes';
import mongoose from 'mongoose';
import AppError from '../../errorHelpers/AppError';
import Account from '../account/account.model';
import Person from '../person/person.model';
import { IPaymentDetails, TransactionType } from './transaction.interface';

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

const getExtraDirection = (
  paymentDetails?: IPaymentDetails
): string | undefined => {
  const direction = paymentDetails?.extraMeta?.direction;
  return typeof direction === 'string' ? direction : undefined;
};

const isInflowTransaction = (
  txType: TransactionType,
  direction?: string
): boolean => {
  if (
    txType === 'income' ||
    txType === 'refund' ||
    txType === 'borrow' ||
    txType === 'baki_take' ||
    txType === 'repayment_in'
  ) {
    return true;
  }
  if (txType === 'deposit' && (direction === 'return' || direction === 'in')) {
    return true;
  }
  return false;
};

const roundCurrency = (value: number): number => {
  const rounded = Math.round(value * 100) / 100;
  return Math.abs(rounded) < 0.005 ? 0 : rounded;
};

export const computeTransactionEffects = (
  tx: TransactionEffectInput
): ComputedEffects => {
  const accountId = tx.accountId ? tx.accountId.toString() : undefined;
  const toAccountId = tx.toAccountId ? tx.toAccountId.toString() : undefined;
  const personId = tx.personId ? tx.personId.toString() : undefined;
  const direction = getExtraDirection(tx.paymentDetails);
  const amount = roundCurrency(tx.amount);
  const feeAmount = roundCurrency(tx.feeAmount || 0);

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
    case 'expense_allocation': {
      break;
    }
  }

  return {
    accountId,
    accountDelta: roundCurrency(accountDelta),
    toAccountId,
    toAccountDelta: roundCurrency(toAccountDelta),
    personId,
    personDelta: roundCurrency(personDelta),
  };
};

export const accumulateAccountDeltas = (
  effectsList: Array<{ effects: ComputedEffects; multiplier: 1 | -1 }>
): Map<string, number> => {
  const deltas = new Map<string, number>();
  for (const item of effectsList) {
    if (item.effects.accountId && item.effects.accountDelta !== 0) {
      const id = item.effects.accountId;
      deltas.set(
        id,
        (deltas.get(id) ?? 0) + item.effects.accountDelta * item.multiplier
      );
    }
    if (item.effects.toAccountId && item.effects.toAccountDelta !== 0) {
      const id = item.effects.toAccountId;
      deltas.set(
        id,
        (deltas.get(id) ?? 0) + item.effects.toAccountDelta * item.multiplier
      );
    }
  }
  return deltas;
};

export const assertProjectedWalletBalances = async (
  userId: string,
  accountDeltas: Map<string, number>
): Promise<void> => {
  const accountIds = Array.from(accountDeltas.entries())
    .filter(([, delta]) => delta < 0)
    .map(([id]) => id);

  if (accountIds.length === 0) {
    return;
  }

  const accounts = await Account.find({
    _id: { $in: accountIds },
    userId,
  });

  const accountMap = new Map(accounts.map((acc) => [acc._id.toString(), acc]));

  for (const id of accountIds) {
    const acc = accountMap.get(id);
    if (!acc) {
      throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
    }
    const delta = accountDeltas.get(id) ?? 0;
    const projectedBalance = roundCurrency(acc.balance + delta);
    if (acc.type !== 'credit_card' && projectedBalance < 0) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Insufficient balance in ${acc.name}`
      );
    }
  }
};

export const applyTransactionEffects = async (
  userId: string,
  effects: ComputedEffects,
  multiplier: 1 | -1
): Promise<void> => {
  const operations: Promise<unknown>[] = [];

  if (effects.accountId && effects.accountDelta !== 0) {
    const delta = roundCurrency(effects.accountDelta * multiplier);
    operations.push(
      Account.findOneAndUpdate(
        { _id: effects.accountId, userId },
        [{ $set: { balance: { $round: [{ $add: ['$balance', delta] }, 2] } } }]
      ).then((updated) => {
        if (!updated) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'Account not found while updating balance'
          );
        }
      })
    );
  }

  if (effects.toAccountId && effects.toAccountDelta !== 0) {
    const delta = roundCurrency(effects.toAccountDelta * multiplier);
    operations.push(
      Account.findOneAndUpdate(
        { _id: effects.toAccountId, userId },
        [{ $set: { balance: { $round: [{ $add: ['$balance', delta] }, 2] } } }]
      ).then((updated) => {
        if (!updated) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'Destination account not found while updating balance'
          );
        }
      })
    );
  }

  if (effects.personId && effects.personDelta !== 0) {
    const delta = roundCurrency(effects.personDelta * multiplier);
    operations.push(
      Person.findOneAndUpdate(
        { _id: effects.personId, userId },
        [{ $set: { netBalance: { $round: [{ $add: ['$netBalance', delta] }, 2] } } }]
      ).then((updated) => {
        if (!updated) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'Person not found while updating balance'
          );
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
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Transaction amount must be greater than 0'
    );
  }

  if (tx.feeAmount < 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Fee amount cannot be negative'
    );
  }

  const direction = getExtraDirection(tx.paymentDetails);
  if (
    isInflowTransaction(tx.txType, direction) &&
    tx.feeAmount > 0 &&
    tx.feeAmount >= tx.amount
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Fee amount must be less than the inflow amount'
    );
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
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Wallet account is required for ${tx.txType}`
    );
  }

  if (tx.txType === 'transfer') {
    if (!tx.toAccountId) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Destination account is required for transfer'
      );
    }
    if (tx.accountId && tx.accountId.toString() === tx.toAccountId.toString()) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Source and destination accounts must be different'
      );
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
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Person selection is required for ${tx.txType}`
    );
  }
};
