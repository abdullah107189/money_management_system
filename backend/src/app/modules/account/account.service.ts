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

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureUniqueAccountName = async (
  userId: string,
  name: string,
  excludeId?: string
): Promise<void> => {
  const query: Record<string, unknown> = {
    userId,
    name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i'),
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  const existing = await Account.findOne(query);
  if (existing) {
    throw new AppError(
      httpStatus.CONFLICT,
      'An account with this name already exists'
    );
  }
};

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
  if (input.type !== 'credit_card' && input.balance < 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Opening balance cannot be negative for ${input.name}`
    );
  }
  await ensureUniqueAccountName(userId, input.name);

  return Account.create({
    userId,
    name: input.name.trim(),
    type: input.type,
    balance: input.balance,
    currency: (input.currency || 'BDT').trim().toUpperCase(),
    color: input.color,
    isArchived: false,
  });
};

const updateAccount = async (
  userId: string,
  accountId: string,
  input: UpdateAccountInput
) => {
  const existing = await Account.findOne({ _id: accountId, userId });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }

  if (input.name !== undefined) {
    await ensureUniqueAccountName(userId, input.name, accountId);
  }

  const nextType = input.type ?? existing.type;
  if (nextType !== 'credit_card' && existing.balance < 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Insufficient balance in ${existing.name} for non-credit account type`
    );
  }

  const updateData: UpdateAccountInput = { ...input };
  if (updateData.name !== undefined) {
    updateData.name = updateData.name.trim();
  }
  if (updateData.currency !== undefined) {
    updateData.currency = updateData.currency.trim().toUpperCase();
  }

  const account = await Account.findOneAndUpdate(
    { _id: accountId, userId },
    { $set: updateData },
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
      'Cannot delete an account that already has transactions'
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

  if (account.type !== 'credit_card' && account.balance + computedDelta < 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Insufficient balance in ${account.name}`
    );
  }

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
