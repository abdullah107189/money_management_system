import httpStatus from 'http-status-codes';
import mongoose from 'mongoose';
import AppError from '../../errorHelpers/AppError';
import Account from '../account/account.model';
import Category from '../category/category.model';
import Person from '../person/person.model';
import {
  accumulateAccountDeltas,
  applyTransactionEffects,
  assertProjectedWalletBalances,
  computeTransactionEffects,
  validateTransactionRequirements,
} from './accounting.engine';
import {
  IPaymentDetails,
  ITransaction,
  TransactionType,
} from './transaction.interface';
import Transaction from './transaction.model';

export interface SplitItemInput {
  personId: string;
  amount: number;
  note?: string;
}

export interface AllocateFromExpenseInput {
  targetKind: 'category' | 'person';
  categoryId?: string;
  personId?: string;
  quantity?: number;
  amount?: number;
  totalItemQty?: number;
  itemUnit?: string;
  itemName?: string;
  txDate?: Date;
  note?: string;
}

export interface CreateTransactionInput {
  txType: TransactionType;
  amount: number;
  feeAmount?: number;
  accountId?: string;
  toAccountId?: string;
  categoryId?: string;
  personId?: string;
  parentTxId?: string;
  note?: string;
  txDate?: Date;
  paymentDetails?: IPaymentDetails;
  splits?: SplitItemInput[];
  direction?: string;
  targetBalance?: number;
}

export interface UpdateTransactionInput {
  txType?: TransactionType;
  amount?: number;
  feeAmount?: number;
  accountId?: string | null;
  toAccountId?: string | null;
  categoryId?: string | null;
  personId?: string | null;
  note?: string;
  txDate?: Date;
  paymentDetails?: IPaymentDetails;
  splits?: SplitItemInput[];
  direction?: string;
}

export interface ListTransactionsFilter {
  type?: TransactionType;
  accountId?: string;
  personId?: string;
  categoryId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  limit?: number;
  page?: number;
}

const EXPENSE_CATEGORY_TX_TYPES: TransactionType[] = [
  'expense',
  'recharge',
  'subscription',
  'fee',
  'split_bill',
  'refund',
  'expense_allocation',
];

const INCOME_CATEGORY_TX_TYPES: TransactionType[] = ['income'];

const verifyReferences = async (
  userId: string,
  refs: {
    txType: TransactionType;
    accountId?: string | null;
    toAccountId?: string | null;
    categoryId?: string | null;
    personId?: string | null;
    parentTxId?: string | null;
    splitPersonIds?: string[];
  }
) => {
  const checks: Promise<void>[] = [];

  let accountBalance: number | undefined;
  let accountCurrency: string | undefined;
  let toAccountCurrency: string | undefined;
  let personNetBalance: number | undefined;
  let personName: string | undefined;

  if (refs.accountId) {
    checks.push(
      Account.findOne({ _id: refs.accountId, userId }).then((doc) => {
        if (!doc) {
          throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
        }
        accountBalance = doc.balance;
        accountCurrency = doc.currency;
      })
    );
  }

  if (refs.toAccountId) {
    checks.push(
      Account.findOne({ _id: refs.toAccountId, userId }).then((doc) => {
        if (!doc) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'Destination account not found'
          );
        }
        toAccountCurrency = doc.currency;
      })
    );
  }

  if (refs.categoryId) {
    checks.push(
      Category.findOne({ _id: refs.categoryId, userId }).then((doc) => {
        if (!doc) {
          throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
        }
        if (
          EXPENSE_CATEGORY_TX_TYPES.includes(refs.txType) &&
          doc.type !== 'expense'
        ) {
          throw new AppError(
            httpStatus.BAD_REQUEST,
            `Category "${doc.name}" is an income category. Select an expense category instead.`
          );
        }
        if (
          INCOME_CATEGORY_TX_TYPES.includes(refs.txType) &&
          doc.type !== 'income'
        ) {
          throw new AppError(
            httpStatus.BAD_REQUEST,
            `Category "${doc.name}" is an expense category. Select an income category instead.`
          );
        }
      })
    );
  }

  if (refs.personId) {
    checks.push(
      Person.findOne({ _id: refs.personId, userId }).then((doc) => {
        if (!doc) {
          throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
        }
        personNetBalance = doc.netBalance;
        personName = doc.name;
      })
    );
  }

  if (refs.parentTxId) {
    checks.push(
      Transaction.findOne({ _id: refs.parentTxId, userId }).then((doc) => {
        if (!doc) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'Parent transaction not found'
          );
        }
      })
    );
  }

  if (refs.splitPersonIds && refs.splitPersonIds.length > 0) {
    const uniqueIds = [...new Set(refs.splitPersonIds)];
    checks.push(
      Person.countDocuments({
        _id: { $in: uniqueIds },
        userId,
      }).then((count) => {
        if (count !== uniqueIds.length) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            'One or more split persons were not found'
          );
        }
      })
    );
  }

  await Promise.all(checks);

  if (
    refs.txType === 'transfer' &&
    accountCurrency &&
    toAccountCurrency &&
    accountCurrency.toUpperCase() !== toAccountCurrency.toUpperCase()
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Cannot transfer between different currencies (${accountCurrency} to ${toAccountCurrency})`
    );
  }

  return { accountBalance, personNetBalance, personName };
};

const normalizePaymentDetails = (
  txType: TransactionType,
  paymentDetails: IPaymentDetails | undefined,
  direction: string | undefined,
  personNetBalance: number | undefined
): IPaymentDetails | undefined => {
  const existingExtra = paymentDetails?.extraMeta ?? {};
  const explicitDir =
    direction ??
    (typeof existingExtra.direction === 'string'
      ? existingExtra.direction
      : undefined);

  let resolvedDir = explicitDir;

  if (txType === 'balance_adjustment' && !resolvedDir) {
    resolvedDir = 'increase';
  } else if (txType === 'debt_offset' && !resolvedDir) {
    resolvedDir =
      personNetBalance !== undefined && personNetBalance < 0
        ? 'reduce_payable'
        : 'reduce_receivable';
  } else if (txType === 'bad_debt' && !resolvedDir) {
    resolvedDir = 'receivable_writeoff';
  }

  if (!paymentDetails && !resolvedDir) {
    return undefined;
  }

  const nextExtra = resolvedDir
    ? { ...existingExtra, direction: resolvedDir }
    : existingExtra;

  return {
    method: paymentDetails?.method,
    referenceNo: paymentDetails?.referenceNo,
    merchantOrBiller: paymentDetails?.merchantOrBiller,
    extraMeta: Object.keys(nextExtra).length > 0 ? nextExtra : undefined,
  };
};

const validateSplitItems = (
  txType: TransactionType,
  billAmount: number,
  splits?: SplitItemInput[]
): void => {
  if (splits !== undefined && splits.length > 0 && txType !== 'split_bill') {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Split entries can only be provided for split_bill transactions'
    );
  }

  if (txType !== 'split_bill') {
    return;
  }

  if (!splits || splits.length === 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Split Bill requires at least one person share'
    );
  }

  const seenPersonIds = new Set<string>();
  let totalSplits = 0;

  for (const item of splits) {
    if (seenPersonIds.has(item.personId)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Duplicate person found in Split Bill entries'
      );
    }
    seenPersonIds.add(item.personId);
    totalSplits += item.amount;
  }

  if (totalSplits > billAmount) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Total split shares cannot exceed the bill amount'
    );
  }
};

const validatePersonBalanceGuards = (params: {
  txType: TransactionType;
  amount: number;
  personNetBalance?: number;
  personName?: string;
  direction?: string;
}): void => {
  const { txType, amount, personNetBalance, personName, direction } = params;
  if (personNetBalance === undefined) {
    return;
  }
  const label = personName || 'This contact';

  if (txType === 'repayment_in') {
    if (personNetBalance <= 0) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `${label} does not owe you anything to receive repayment for`
      );
    }
    if (amount > personNetBalance) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Repayment amount (${amount}) exceeds receivable from ${label} (${personNetBalance})`
      );
    }
  } else if (txType === 'repayment_out') {
    if (personNetBalance >= 0) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `You do not owe anything to ${label}`
      );
    }
    const payable = Math.abs(personNetBalance);
    if (amount > payable) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Payment amount (${amount}) exceeds payable to ${label} (${payable})`
      );
    }
  } else if (
    txType === 'deposit' &&
    (direction === 'return' || direction === 'in')
  ) {
    if (personNetBalance <= 0) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `${label} does not hold an outstanding receivable deposit`
      );
    }
    if (amount > personNetBalance) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Deposit return (${amount}) exceeds receivable balance with ${label} (${personNetBalance})`
      );
    }
  } else if (txType === 'bad_debt') {
    if (direction === 'payable_writeoff') {
      if (personNetBalance >= 0 || amount > Math.abs(personNetBalance)) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          `Bad debt write-off exceeds payable balance with ${label}`
        );
      }
    } else if (personNetBalance <= 0 || amount > personNetBalance) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Bad debt write-off (${amount}) exceeds receivable balance from ${label} (${Math.max(0, personNetBalance)})`
      );
    }
  } else if (txType === 'debt_offset') {
    if (direction === 'reduce_payable') {
      if (personNetBalance >= 0 || amount > Math.abs(personNetBalance)) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          `Offset amount exceeds payable balance with ${label}`
        );
      }
    } else if (personNetBalance <= 0 || amount > personNetBalance) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Offset amount exceeds receivable balance with ${label}`
      );
    }
  }
};

const populateTransactionQuery = <T>(
  query: mongoose.Query<T, ITransaction>
) =>
  query
    .populate('accountId', 'name type color currency')
    .populate('toAccountId', 'name type color currency')
    .populate('categoryId', 'name type icon color')
    .populate('personId', 'name phone note netBalance');

const createTransaction = async (
  userId: string,
  input: CreateTransactionInput
) => {
  const splitPersonIds = input.splits?.map((s) => s.personId);
  const { accountBalance, personNetBalance, personName } =
    await verifyReferences(userId, {
      txType: input.txType,
      accountId: input.accountId,
      toAccountId: input.toAccountId,
      categoryId: input.categoryId,
      personId: input.personId,
      parentTxId: input.parentTxId,
      splitPersonIds,
    });

  let resolvedAmount = input.amount;
  let resolvedDirection = input.direction;

  if (
    input.txType === 'balance_adjustment' &&
    input.targetBalance !== undefined
  ) {
    if (accountBalance === undefined) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Wallet account is required for balance adjustment'
      );
    }
    const delta = input.targetBalance - accountBalance;
    resolvedAmount = Math.abs(delta);
    resolvedDirection = delta < 0 ? 'decrease' : 'increase';
  }

  const normalizedPaymentDetails = normalizePaymentDetails(
    input.txType,
    input.paymentDetails,
    resolvedDirection,
    personNetBalance
  );

  const feeAmount = input.feeAmount ?? 0;

  if (input.txType === 'expense_allocation' && !input.parentTxId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Expense allocation must be linked to a parent purchase'
    );
  }

  validateTransactionRequirements({
    txType: input.txType,
    amount: resolvedAmount,
    feeAmount,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    personId: input.personId,
    paymentDetails: normalizedPaymentDetails,
  });

  validateSplitItems(input.txType, resolvedAmount, input.splits);

  const resolvedMetaDir =
    typeof normalizedPaymentDetails?.extraMeta?.direction === 'string'
      ? normalizedPaymentDetails.extraMeta.direction
      : undefined;

  validatePersonBalanceGuards({
    txType: input.txType,
    amount: resolvedAmount,
    personNetBalance,
    personName,
    direction: resolvedMetaDir,
  });

  const parentEffects = computeTransactionEffects({
    txType: input.txType,
    amount: resolvedAmount,
    feeAmount,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    personId: input.personId,
    paymentDetails: normalizedPaymentDetails,
  });

  const projectedDeltas = accumulateAccountDeltas([
    { effects: parentEffects, multiplier: 1 },
  ]);
  await assertProjectedWalletBalances(userId, projectedDeltas);

  const txDoc = await Transaction.create({
    userId,
    txType: input.txType,
    amount: resolvedAmount,
    feeAmount,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    categoryId: input.categoryId,
    personId: input.personId,
    parentTxId: input.parentTxId,
    note: input.note,
    txDate: input.txDate ?? new Date(),
    paymentDetails: normalizedPaymentDetails,
  });

  await applyTransactionEffects(userId, parentEffects, 1);

  if (input.txType === 'split_bill' && input.splits && input.splits.length > 0) {
    for (const split of input.splits) {
      const childDoc = await Transaction.create({
        userId,
        txType: 'baki_give',
        amount: split.amount,
        feeAmount: 0,
        personId: split.personId,
        parentTxId: txDoc._id,
        categoryId: input.categoryId,
        note: split.note ?? input.note ?? 'Split bill share',
        txDate: txDoc.txDate,
        paymentDetails: {
          method: 'split_bill',
          extraMeta: {
            parentAmount: txDoc.amount,
          },
        },
      });
      const childEffects = computeTransactionEffects(childDoc);
      await applyTransactionEffects(userId, childEffects, 1);
    }
  }

  return populateTransactionQuery(Transaction.findById(txDoc._id));
};

const listTransactions = async (
  userId: string,
  filter: ListTransactionsFilter
) => {
  const query: Record<string, unknown> = { userId };

  if (filter.type) {
    query.txType = filter.type;
  }

  if (filter.accountId) {
    query.$or = [
      { accountId: filter.accountId },
      { toAccountId: filter.accountId },
    ];
  }

  if (filter.personId) {
    query.personId = filter.personId;
  }

  if (filter.categoryId) {
    query.categoryId = filter.categoryId;
  }

  if (filter.startDate || filter.endDate) {
    const dateRange: Record<string, Date> = {};
    if (filter.startDate) {
      dateRange.$gte = filter.startDate;
    }
    if (filter.endDate) {
      dateRange.$lte = filter.endDate;
    }
    query.txDate = dateRange;
  }

  if (filter.search) {
    const escaped = filter.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const [matchingCategories, matchingPeople] = await Promise.all([
      Category.find({ userId, name: regex }).select('_id'),
      Person.find({ userId, name: regex }).select('_id'),
    ]);

    const searchOr: Record<string, unknown>[] = [
      { note: regex },
      { 'paymentDetails.merchantOrBiller': regex },
      { 'paymentDetails.referenceNo': regex },
      { 'paymentDetails.method': regex },
      { txType: regex },
    ];

    if (matchingCategories.length > 0) {
      searchOr.push({
        categoryId: { $in: matchingCategories.map((c) => c._id) },
      });
    }

    if (matchingPeople.length > 0) {
      searchOr.push({
        personId: { $in: matchingPeople.map((p) => p._id) },
      });
    }

    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchOr }];
      delete query.$or;
    } else {
      query.$or = searchOr;
    }
  }

  const limit = filter.limit ?? 100;
  const page = filter.page ?? 1;
  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    populateTransactionQuery(
      Transaction.find(query)
        .sort({ txDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ),
    Transaction.countDocuments(query),
  ]);

  return {
    transactions,
    total,
    page,
    limit,
  };
};

const getTransactionById = async (userId: string, txId: string) => {
  const transaction = await populateTransactionQuery(
    Transaction.findOne({ _id: txId, userId })
  );
  if (!transaction) {
    throw new AppError(httpStatus.NOT_FOUND, 'Transaction not found');
  }

  const childTransactions = await populateTransactionQuery(
    Transaction.find({ userId, parentTxId: transaction._id }).sort({
      createdAt: 1,
    })
  );

  return {
    transaction,
    childTransactions,
  };
};

const updateTransaction = async (
  userId: string,
  txId: string,
  input: UpdateTransactionInput
) => {
  const existing = await Transaction.findOne({ _id: txId, userId });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, 'Transaction not found');
  }

  if (existing.parentTxId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Split bill child entries cannot be edited individually. Edit the parent split bill instead.'
    );
  }

  if (input.txType !== undefined && input.txType !== existing.txType) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Transaction type cannot be changed. Delete this entry and create a new one instead.'
    );
  }

  const nextAccountId =
    input.accountId === null
      ? undefined
      : (input.accountId ?? existing.accountId?.toString());
  const nextToAccountId =
    input.toAccountId === null
      ? undefined
      : (input.toAccountId ?? existing.toAccountId?.toString());
  const nextCategoryId =
    input.categoryId === null
      ? undefined
      : (input.categoryId ?? existing.categoryId?.toString());
  const nextPersonId =
    input.personId === null
      ? undefined
      : (input.personId ?? existing.personId?.toString());

  const splitPersonIds = input.splits?.map((s) => s.personId);
  const { personNetBalance, personName } = await verifyReferences(userId, {
    txType: existing.txType,
    accountId: nextAccountId,
    toAccountId: nextToAccountId,
    categoryId: nextCategoryId,
    personId: nextPersonId,
    splitPersonIds,
  });

  const nextTxType = existing.txType;
  const nextAmount = input.amount ?? existing.amount;
  const nextFeeAmount = input.feeAmount ?? existing.feeAmount;
  const mergedPaymentDetails: IPaymentDetails | undefined = input.paymentDetails
    ? {
        method: input.paymentDetails.method ?? existing.paymentDetails?.method,
        referenceNo:
          input.paymentDetails.referenceNo ??
          existing.paymentDetails?.referenceNo,
        merchantOrBiller:
          input.paymentDetails.merchantOrBiller ??
          existing.paymentDetails?.merchantOrBiller,
        extraMeta: {
          ...(existing.paymentDetails?.extraMeta ?? {}),
          ...(input.paymentDetails.extraMeta ?? {}),
        },
      }
    : existing.paymentDetails;

  const nextPaymentDetails = normalizePaymentDetails(
    nextTxType,
    mergedPaymentDetails,
    input.direction,
    personNetBalance
  );

  validateTransactionRequirements({
    txType: nextTxType,
    amount: nextAmount,
    feeAmount: nextFeeAmount,
    accountId: nextAccountId,
    toAccountId: nextToAccountId,
    personId: nextPersonId,
    paymentDetails: nextPaymentDetails,
  });

  const existingChildren =
    nextTxType === 'split_bill' || nextTxType === 'expense'
      ? await Transaction.find({ userId, parentTxId: existing._id })
      : [];

  if (nextTxType === 'split_bill') {
    const splitsToValidate: SplitItemInput[] =
      input.splits !== undefined
        ? input.splits
        : existingChildren.map((child) => ({
            personId: child.personId ? child.personId.toString() : '',
            amount: child.amount,
            note: child.note,
          }));
    validateSplitItems(nextTxType, nextAmount, splitsToValidate);
  } else {
    if (input.splits !== undefined && input.splits.length > 0) {
      validateSplitItems(nextTxType, nextAmount, input.splits);
    }
    if (existingChildren.length > 0) {
      const allocatedSum =
        Math.round(
          existingChildren.reduce((sum, child) => sum + child.amount, 0) * 100
        ) / 100;
      if (nextAmount < allocatedSum) {
        throw new AppError(
          httpStatus.BAD_REQUEST,
          `Amount cannot be less than already allocated shares (${allocatedSum})`
        );
      }
    }
  }

  const oldEffects = computeTransactionEffects(existing);
  const newEffects = computeTransactionEffects({
    txType: nextTxType,
    amount: nextAmount,
    feeAmount: nextFeeAmount,
    accountId: nextAccountId,
    toAccountId: nextToAccountId,
    personId: nextPersonId,
    paymentDetails: nextPaymentDetails,
  });

  const projectedBalanceBase =
    personNetBalance !== undefined &&
    existing.personId &&
    nextPersonId === existing.personId.toString()
      ? personNetBalance - oldEffects.personDelta
      : personNetBalance;

  const resolvedMetaDir =
    typeof nextPaymentDetails?.extraMeta?.direction === 'string'
      ? nextPaymentDetails.extraMeta.direction
      : undefined;

  validatePersonBalanceGuards({
    txType: nextTxType,
    amount: nextAmount,
    personNetBalance: projectedBalanceBase,
    personName,
    direction: resolvedMetaDir,
  });

  const childRollbackPairs = existingChildren.map((child) => ({
    effects: computeTransactionEffects(child),
    multiplier: -1 as const,
  }));

  const projectedWalletDeltas = accumulateAccountDeltas([
    { effects: oldEffects, multiplier: -1 },
    ...childRollbackPairs,
    { effects: newEffects, multiplier: 1 },
  ]);
  await assertProjectedWalletBalances(userId, projectedWalletDeltas);

  await applyTransactionEffects(userId, oldEffects, -1);

  try {
    existing.amount = nextAmount;
    existing.feeAmount = nextFeeAmount;
    existing.accountId = nextAccountId
      ? new mongoose.Types.ObjectId(nextAccountId)
      : undefined;
    existing.toAccountId = nextToAccountId
      ? new mongoose.Types.ObjectId(nextToAccountId)
      : undefined;
    existing.categoryId = nextCategoryId
      ? new mongoose.Types.ObjectId(nextCategoryId)
      : undefined;
    existing.personId = nextPersonId
      ? new mongoose.Types.ObjectId(nextPersonId)
      : undefined;
    if (input.note !== undefined) {
      existing.note = input.note;
    }
    if (input.txDate !== undefined) {
      existing.txDate = input.txDate;
    }
    existing.paymentDetails = nextPaymentDetails;

    await existing.save();
    await applyTransactionEffects(userId, newEffects, 1);

    if (nextTxType === 'split_bill' && input.splits !== undefined) {
      for (const child of existingChildren) {
        const childEffects = computeTransactionEffects(child);
        await applyTransactionEffects(userId, childEffects, -1);
        await Transaction.deleteOne({ _id: child._id, userId });
      }
      for (const split of input.splits) {
        const childDoc = await Transaction.create({
          userId,
          txType: 'baki_give',
          amount: split.amount,
          feeAmount: 0,
          personId: split.personId,
          parentTxId: existing._id,
          categoryId: existing.categoryId,
          note: split.note ?? existing.note ?? 'Split bill share',
          txDate: existing.txDate,
          paymentDetails: {
            method: 'split_bill',
            extraMeta: {
              parentAmount: existing.amount,
            },
          },
        });
        const childEffects = computeTransactionEffects(childDoc);
        await applyTransactionEffects(userId, childEffects, 1);
      }
    }
  } catch (error) {
    await applyTransactionEffects(userId, oldEffects, 1);
    throw error;
  }

  return populateTransactionQuery(Transaction.findById(existing._id));
};

const deleteTransaction = async (userId: string, txId: string) => {
  const existing = await Transaction.findOne({ _id: txId, userId });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, 'Transaction not found');
  }

  if (
    existing.parentTxId &&
    existing.txType !== 'expense_allocation' &&
    existing.paymentDetails?.method !== 'item_allocation'
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Split bill child entries cannot be deleted individually. Edit or delete the parent split bill instead.'
    );
  }

  const children = await Transaction.find({
    userId,
    parentTxId: existing._id,
  });

  const parentEffects = computeTransactionEffects(existing);
  const childEffectsList = children.map((child) => ({
    effects: computeTransactionEffects(child),
    multiplier: -1 as const,
  }));

  const projectedWalletDeltas = accumulateAccountDeltas([
    { effects: parentEffects, multiplier: -1 },
    ...childEffectsList,
  ]);
  await assertProjectedWalletBalances(userId, projectedWalletDeltas);

  for (const child of children) {
    const childEffects = computeTransactionEffects(child);
    await applyTransactionEffects(userId, childEffects, -1);
    await Transaction.deleteOne({ _id: child._id, userId });
  }

  await applyTransactionEffects(userId, parentEffects, -1);
  await Transaction.deleteOne({ _id: existing._id, userId });
};

const roundTwo = (value: number): number => Math.round(value * 100) / 100;

const allocateFromExpense = async (
  userId: string,
  parentTxId: string,
  input: AllocateFromExpenseInput
) => {
  const parent = await Transaction.findOne({ _id: parentTxId, userId });
  if (!parent) {
    throw new AppError(httpStatus.NOT_FOUND, 'Parent transaction not found');
  }

  if (parent.parentTxId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Cannot allocate from a child allocation entry'
    );
  }

  if (parent.txType !== 'expense' && parent.txType !== 'split_bill') {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Only expense or split bill purchases can be allocated into shares'
    );
  }

  if (input.targetKind === 'category') {
    await verifyReferences(userId, {
      txType: 'expense_allocation',
      categoryId: input.categoryId,
    });
  } else {
    await verifyReferences(userId, {
      txType: 'baki_give',
      personId: input.personId,
    });
  }

  const existingChildren = await Transaction.find({
    userId,
    parentTxId: parent._id,
  });

  const alreadyAllocatedAmount = roundTwo(
    existingChildren.reduce((sum, child) => sum + child.amount, 0)
  );
  const remainingAmount = Math.max(
    0,
    roundTwo(parent.amount - alreadyAllocatedAmount)
  );

  if (remainingAmount <= 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'All value from this purchase has already been allocated'
    );
  }

  const existingExtra = { ...(parent.paymentDetails?.extraMeta ?? {}) };
  const storedQty =
    typeof existingExtra.itemQty === 'number' && existingExtra.itemQty > 0
      ? existingExtra.itemQty
      : undefined;
  const effectiveParentQty = input.totalItemQty ?? storedQty;
  const effectiveUnit =
    input.itemUnit?.trim() ||
    (typeof existingExtra.itemUnit === 'string' && existingExtra.itemUnit
      ? existingExtra.itemUnit
      : 'pcs');
  const effectiveItemName =
    input.itemName?.trim() ||
    (typeof existingExtra.itemName === 'string' && existingExtra.itemName
      ? existingExtra.itemName
      : parent.paymentDetails?.referenceNo);

  const alreadyAllocatedQty = existingChildren.reduce((sum, child) => {
    const qty = child.paymentDetails?.extraMeta?.quantity;
    return sum + (typeof qty === 'number' && qty > 0 ? qty : 0);
  }, 0);

  if (
    effectiveParentQty !== undefined &&
    alreadyAllocatedQty > effectiveParentQty + 0.0001
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Total quantity cannot be less than already allocated quantity (${alreadyAllocatedQty} ${effectiveUnit})`
    );
  }

  if (input.quantity !== undefined && effectiveParentQty !== undefined) {
    const remainingQty = Math.max(
      0,
      roundTwo(effectiveParentQty - alreadyAllocatedQty)
    );
    if (input.quantity > remainingQty + 0.0001) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `Only ${remainingQty} ${effectiveUnit} remaining to allocate`
      );
    }
  }

  let resolvedAmount: number;
  if (input.amount !== undefined) {
    resolvedAmount = roundTwo(input.amount);
  } else if (input.quantity !== undefined && effectiveParentQty) {
    if (
      Math.abs(alreadyAllocatedQty + input.quantity - effectiveParentQty) <
      0.0001
    ) {
      resolvedAmount = remainingAmount;
    } else {
      resolvedAmount = roundTwo(
        (parent.amount / effectiveParentQty) * input.quantity
      );
    }
  } else {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Set total item quantity or enter a money amount for this allocation'
    );
  }

  if (
    resolvedAmount > remainingAmount &&
    resolvedAmount <= remainingAmount + 0.01
  ) {
    resolvedAmount = remainingAmount;
  }

  if (resolvedAmount <= 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Allocated amount must be greater than 0'
    );
  }

  if (resolvedAmount > remainingAmount) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Allocation amount (${resolvedAmount}) exceeds remaining unallocated purchase (${remainingAmount})`
    );
  }

  if (
    input.totalItemQty !== undefined ||
    input.itemUnit !== undefined ||
    input.itemName !== undefined
  ) {
    const nextExtra = {
      ...existingExtra,
      ...(effectiveParentQty !== undefined
        ? { itemQty: effectiveParentQty }
        : {}),
      ...(input.quantity !== undefined || effectiveParentQty !== undefined
        ? { itemUnit: effectiveUnit }
        : {}),
      ...(effectiveItemName ? { itemName: effectiveItemName } : {}),
    };
    parent.paymentDetails = {
      method: parent.paymentDetails?.method,
      referenceNo: parent.paymentDetails?.referenceNo,
      merchantOrBiller: parent.paymentDetails?.merchantOrBiller,
      extraMeta: nextExtra,
    };
    await parent.save();
  }

  const unitPrice =
    input.quantity && input.quantity > 0
      ? roundTwo(resolvedAmount / input.quantity)
      : effectiveParentQty
        ? roundTwo(parent.amount / effectiveParentQty)
        : undefined;

  const autoNote = input.quantity
    ? `${input.quantity} ${effectiveUnit}${effectiveItemName ? ` ${effectiveItemName}` : ''} ${
        input.targetKind === 'person' ? 'lent' : 'allocated'
      }`
    : input.targetKind === 'person'
      ? 'Shared item lent from purchase'
      : 'Allocated from bulk purchase';

  const resolvedNote = input.note?.trim() || autoNote;

  const childMeta: Record<string, unknown> = {
    parentAmount: parent.amount,
    targetKind: input.targetKind,
  };
  if (input.quantity !== undefined) {
    childMeta.quantity = input.quantity;
    childMeta.itemUnit = effectiveUnit;
  }
  if (unitPrice !== undefined) {
    childMeta.unitPrice = unitPrice;
  }
  if (effectiveItemName) {
    childMeta.itemName = effectiveItemName;
  }

  const childDoc = await Transaction.create({
    userId,
    txType: input.targetKind === 'person' ? 'baki_give' : 'expense_allocation',
    amount: resolvedAmount,
    feeAmount: 0,
    categoryId:
      input.targetKind === 'category' ? input.categoryId : parent.categoryId,
    personId: input.targetKind === 'person' ? input.personId : undefined,
    parentTxId: parent._id,
    note: resolvedNote,
    txDate: input.txDate ?? new Date(),
    paymentDetails: {
      method: 'item_allocation',
      extraMeta: childMeta,
    },
  });

  const childEffects = computeTransactionEffects(childDoc);
  await applyTransactionEffects(userId, childEffects, 1);

  return getTransactionById(userId, parent._id.toString());
};

export const TransactionServices = {
  createTransaction,
  listTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  allocateFromExpense,
};
