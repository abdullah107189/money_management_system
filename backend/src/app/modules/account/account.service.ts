import httpStatus from 'http-status-codes';
import AppError from '../../errorHelpers/AppError';
import Transaction from '../transaction/transaction.model';
import { TransactionServices } from '../transaction/transaction.service';
import Account from './account.model';

interface CreateAccountInput {
  name: string;
  type: 'cash' | 'bank' | 'mobile_banking' | 'credit_card' | 'savings';
  balance: number;
  currency: string;
  color: string;
}

interface UpdateAccountInput {
  name?: string;
  type?: 'cash' | 'bank' | 'mobile_banking' | 'credit_card' | 'savings';
  currency?: string;
  color?: string;
  isArchived?: boolean;
}

interface AdjustBalanceInput {
  newBalance?: number;
  delta?: number;
  note?: string;
  txDate?: Date;
}

const listAccounts = async (userId: string, includeArchived = false) => {
  const filter: Record<string, unknown> = { userId };
  if (!includeArchived) {
    filter.isArchived = false;
  }
  return Account.find(filter).sort({ createdAt: 1 });
};

const getAccountById = async (userId: string, accountId: string) => {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }
  return account;
};

const createAccount = async (userId: string, input: CreateAccountInput) => {
  return Account.create({
    userId,
    name: input.name,
    type: input.type,
    balance: input.balance,
    currency: input.currency,
    color: input.color,
    isArchived: false,
  });
};

const updateAccount = async (
  userId: string,
  accountId: string,
  input: UpdateAccountInput
) => {
  const account = await Account.findOneAndUpdate(
    { _id: accountId, userId },
    { $set: input },
    { new: true, runValidators: true }
  );
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }
  return account;
};

const archiveAccount = async (
  userId: string,
  accountId: string,
  isArchived = true
) => {
  const account = await Account.findOneAndUpdate(
    { _id: accountId, userId },
    { $set: { isArchived } },
    { new: true }
  );
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }
  return account;
};

const deleteAccount = async (userId: string, accountId: string) => {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }

  const txCount = await Transaction.countDocuments({
    userId,
    $or: [{ accountId }, { toAccountId: accountId }],
  });

  if (txCount > 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Cannot delete account with existing transactions; archive it instead'
    );
  }

  await Account.deleteOne({ _id: accountId, userId });
};

const adjustAccountBalance = async (
  userId: string,
  accountId: string,
  input: AdjustBalanceInput
) => {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }

  const computedDelta =
    input.newBalance !== undefined
      ? input.newBalance - account.balance
      : (input.delta ?? 0);

  const direction = computedDelta < 0 ? 'decrease' : 'increase';
  const amount = Math.abs(computedDelta);

  const transaction = await TransactionServices.createTransaction(userId, {
    txType: 'balance_adjustment',
    amount,
    feeAmount: 0,
    accountId: account._id.toString(),
    note: input.note ?? 'Direct balance adjustment',
    txDate: input.txDate ?? new Date(),
    direction,
    paymentDetails: {
      method: 'manual_adjustment',
      extraMeta: {
        direction,
        previousBalance: account.balance,
        newBalance: account.balance + computedDelta,
      },
    },
  });

  const updatedAccount = await Account.findById(account._id);
  return {
    account: updatedAccount,
    transaction,
  };
};

export const AccountServices = {
  listAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  archiveAccount,
  deleteAccount,
  adjustAccountBalance,
};
