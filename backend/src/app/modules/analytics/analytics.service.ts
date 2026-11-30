import httpStatus from 'http-status-codes';
import mongoose from 'mongoose';
import AppError from '../../errorHelpers/AppError';
import Account from '../account/account.model';
import Category from '../category/category.model';
import Person from '../person/person.model';
import { TransactionType } from '../transaction/transaction.interface';
import Transaction from '../transaction/transaction.model';

interface AnalyticsSummaryQuery {
  month?: string;
  startDate?: Date;
  endDate?: Date;
}

const EXPENSE_TX_TYPES: TransactionType[] = [
  'expense',
  'recharge',
  'subscription',
  'fee',
  'split_bill',
  'expense_allocation',
];

const UTC_PLUS_6_MS = 6 * 60 * 60 * 1000;

const roundOne = (value: number): number => Math.round(value * 10) / 10;

const roundTwo = (value: number): number => Math.round(value * 100) / 100;

const shiftMonthStr = (monthStr: string, delta: number): string => {
  const [yearPart, monthPart] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(yearPart, monthPart - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
};

const getUtcPlus6MonthKey = (date: Date): string => {
  const shifted = new Date(date.getTime() + UTC_PLUS_6_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const formatMonthShortLabel = (monthStr: string): string => {
  const [, monthPart] = monthStr.split('-').map(Number);
  return SHORT_MONTHS[(monthPart - 1) % 12] ?? monthStr;
};

const getCurrentMonthUtcPlus6 = (): string => {
  const shifted = new Date(Date.now() + UTC_PLUS_6_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const getUtcPlus6MonthRange = (
  monthStr?: string
): { month: string; startDate: Date; endDate: Date } => {
  const resolvedMonth = monthStr || getCurrentMonthUtcPlus6();
  const [yearPart, monthPart] = resolvedMonth.split('-').map(Number);
  const startUtcMs =
    Date.UTC(yearPart, monthPart - 1, 1, 0, 0, 0, 0) - UTC_PLUS_6_MS;
  const endUtcMs =
    Date.UTC(yearPart, monthPart, 1, 0, 0, 0, 0) - UTC_PLUS_6_MS - 1;
  return {
    month: resolvedMonth,
    startDate: new Date(startUtcMs),
    endDate: new Date(endUtcMs),
  };
};

interface CategoryAccumulator {
  categoryId: string;
  name: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
  total: number;
  count: number;
}

const getAnalyticsSummary = async (
  userId: string,
  query: AnalyticsSummaryQuery = {}
) => {
  const monthRange = getUtcPlus6MonthRange(query.month);
  const startDate = query.startDate ?? monthRange.startDate;
  const endDate = query.endDate ?? monthRange.endDate;
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [accounts, people, periodTransactions, recentTransactions] =
    await Promise.all([
      Account.find({ userId, isArchived: false }).sort({ createdAt: 1 }),
      Person.find({ userId }),
      Transaction.find({
        userId: userObjectId,
        txDate: { $gte: startDate, $lte: endDate },
      }).populate('categoryId', 'name type icon color'),
      Transaction.find({ userId: userObjectId })
        .populate('accountId', 'name type color currency')
        .populate('toAccountId', 'name type color currency')
        .populate('categoryId', 'name type icon color')
        .populate('personId', 'name phone note netBalance')
        .sort({ txDate: -1, createdAt: -1 })
        .limit(5),
    ]);

  const totalNetWorth = roundTwo(
    accounts.reduce((sum, acc) => sum + acc.balance, 0)
  );

  const positiveWalletTotal = accounts.reduce(
    (sum, acc) => sum + (acc.balance > 0 ? acc.balance : 0),
    0
  );

  const walletDistribution = accounts.map((acc) => ({
    accountId: acc._id.toString(),
    name: acc.name,
    type: acc.type,
    color: acc.color,
    balance: roundTwo(acc.balance),
    percentage:
      positiveWalletTotal > 0 && acc.balance > 0
        ? roundOne((acc.balance / positiveWalletTotal) * 100)
        : 0,
  }));

  let totalReceivables = 0;
  let totalPayables = 0;
  for (const person of people) {
    const cleanNet = roundTwo(person.netBalance);
    if (cleanNet > 0) {
      totalReceivables += cleanNet;
    } else if (cleanNet < 0) {
      totalPayables += Math.abs(cleanNet);
    }
  }
  totalReceivables = roundTwo(totalReceivables);
  totalPayables = roundTwo(totalPayables);

  const parentExpenseIds = periodTransactions
    .filter(
      (tx) =>
        EXPENSE_TX_TYPES.includes(tx.txType) &&
        tx.txType !== 'expense_allocation'
    )
    .map((tx) => tx._id);

  const allocationOffsetMap = new Map<string, number>();
  if (parentExpenseIds.length > 0) {
    const childAllocations = await Transaction.find({
      userId: userObjectId,
      parentTxId: { $in: parentExpenseIds },
    });
    for (const child of childAllocations) {
      if (child.parentTxId) {
        const key = child.parentTxId.toString();
        allocationOffsetMap.set(
          key,
          (allocationOffsetMap.get(key) ?? 0) + child.amount
        );
      }
    }
  }

  let monthlyIncome = 0;
  let monthlyExpense = 0;

  let loanBakiGiven = 0;
  let loanBakiTaken = 0;
  let repaymentIn = 0;
  let repaymentOut = 0;
  let transfersTotal = 0;
  let transferFees = 0;
  let refundsTotal = 0;
  let depositsPaid = 0;
  let depositsReturned = 0;
  let badDebtTotal = 0;
  let debtOffsetTotal = 0;
  let adjustmentsCount = 0;

  const expenseCatMap = new Map<string, CategoryAccumulator>();
  const incomeCatMap = new Map<string, CategoryAccumulator>();

  const accumulateCategory = (
    targetMap: Map<string, CategoryAccumulator>,
    type: 'expense' | 'income',
    rawCategory: unknown,
    value: number
  ) => {
    if (value <= 0) {
      return;
    }
    if (
      rawCategory &&
      typeof rawCategory === 'object' &&
      'name' in rawCategory
    ) {
      const cat = rawCategory as {
        _id: mongoose.Types.ObjectId;
        name: string;
        icon?: string;
        color?: string;
      };
      const key = cat._id.toString();
      const existing = targetMap.get(key);
      if (existing) {
        existing.total += value;
        existing.count += 1;
      } else {
        targetMap.set(key, {
          categoryId: key,
          name: cat.name,
          type,
          icon: cat.icon || 'tag',
          color: cat.color || '#64748B',
          total: value,
          count: 1,
        });
      }
      return;
    }

    const fallbackKey = `uncategorized_${type}`;
    const existing = targetMap.get(fallbackKey);
    if (existing) {
      existing.total += value;
      existing.count += 1;
    } else {
      targetMap.set(fallbackKey, {
        categoryId: fallbackKey,
        name: type === 'expense' ? 'Uncategorized Expense' : 'Other Income',
        type,
        icon: 'tag',
        color: '#64748B',
        total: value,
        count: 1,
      });
    }
  };

  for (const tx of periodTransactions) {
    if (tx.txType === 'income') {
      const netInflow = Math.max(0, tx.amount - (tx.feeAmount || 0));
      monthlyIncome += netInflow;
      accumulateCategory(incomeCatMap, 'income', tx.categoryId, netInflow);
    } else if (EXPENSE_TX_TYPES.includes(tx.txType)) {
      const allocationOffset =
        tx.txType !== 'expense_allocation'
          ? (allocationOffsetMap.get(tx._id.toString()) ?? 0)
          : 0;
      const effectiveAmount = Math.max(
        0,
        tx.amount + (tx.feeAmount || 0) - allocationOffset
      );
      monthlyExpense += effectiveAmount;
      accumulateCategory(
        expenseCatMap,
        'expense',
        tx.categoryId,
        effectiveAmount
      );
    } else if (tx.txType === 'baki_give' || tx.txType === 'lend') {
      loanBakiGiven += tx.amount;
    } else if (tx.txType === 'baki_take' || tx.txType === 'borrow') {
      loanBakiTaken += tx.amount;
    } else if (tx.txType === 'repayment_in') {
      repaymentIn += tx.amount;
    } else if (tx.txType === 'repayment_out') {
      repaymentOut += tx.amount;
    } else if (tx.txType === 'transfer') {
      transfersTotal += tx.amount;
      transferFees += tx.feeAmount || 0;
    } else if (tx.txType === 'refund') {
      refundsTotal += Math.max(0, tx.amount - (tx.feeAmount || 0));
    } else if (tx.txType === 'deposit') {
      const direction = tx.paymentDetails?.extraMeta?.direction;
      if (direction === 'return' || direction === 'in') {
        depositsReturned += tx.amount;
      } else {
        depositsPaid += tx.amount;
      }
    } else if (tx.txType === 'bad_debt') {
      badDebtTotal += tx.amount;
    } else if (tx.txType === 'debt_offset') {
      debtOffsetTotal += tx.amount;
    } else if (tx.txType === 'balance_adjustment') {
      adjustmentsCount += 1;
    }
  }

  const roundedMonthlyIncome = roundTwo(monthlyIncome);
  const roundedMonthlyExpense = roundTwo(monthlyExpense);
  const netSavings = roundTwo(roundedMonthlyIncome - roundedMonthlyExpense);
  const expensePct =
    roundedMonthlyIncome > 0
      ? roundOne((roundedMonthlyExpense / roundedMonthlyIncome) * 100)
      : roundedMonthlyExpense > 0
        ? 100
        : 0;
  const savingsPct =
    roundedMonthlyIncome > 0
      ? roundOne((netSavings / roundedMonthlyIncome) * 100)
      : 0;

  const expenseCategories = Array.from(expenseCatMap.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      total: roundTwo(item.total),
      percentage:
        roundedMonthlyExpense > 0
          ? roundOne((item.total / roundedMonthlyExpense) * 100)
          : 0,
    }));

  const incomeCategories = Array.from(incomeCatMap.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      total: roundTwo(item.total),
      percentage:
        roundedMonthlyIncome > 0
          ? roundOne((item.total / roundedMonthlyIncome) * 100)
          : 0,
    }));

  const categoryTotals = [...expenseCategories, ...incomeCategories].sort(
    (a, b) => b.total - a.total
  );

  return {
    totalNetWorth,
    netWorthIncludingDebts: roundTwo(
      totalNetWorth + totalReceivables - totalPayables
    ),
    monthlyIncome: roundedMonthlyIncome,
    monthlyExpense: roundedMonthlyExpense,
    netSavings,
    expensePct,
    savingsPct,
    expenseCategories,
    incomeCategories,
    categoryTotals,
    walletDistribution,
    othersSummary: {
      loanBakiGiven: roundTwo(loanBakiGiven),
      loanBakiTaken: roundTwo(loanBakiTaken),
      repaymentIn: roundTwo(repaymentIn),
      repaymentOut: roundTwo(repaymentOut),
      transfersTotal: roundTwo(transfersTotal),
      transferFees: roundTwo(transferFees),
      refundsTotal: roundTwo(refundsTotal),
      depositsPaid: roundTwo(depositsPaid),
      depositsReturned: roundTwo(depositsReturned),
      badDebtTotal: roundTwo(badDebtTotal),
      debtOffsetTotal: roundTwo(debtOffsetTotal),
      adjustmentsCount,
    },
    totalReceivables,
    totalPayables,
    recentTransactions,
    period: {
      month: monthRange.month,
      startDate,
      endDate,
    },
  };
};

interface CategoryTrendQuery {
  categoryId: string;
  type?: 'expense' | 'income';
  month?: string;
  months?: number;
}

const getCategoryTrend = async (userId: string, query: CategoryTrendQuery) => {
  const selectedMonth = query.month || getCurrentMonthUtcPlus6();
  const monthCount = Math.min(12, Math.max(3, query.months ?? 6));
  const resolvedType: 'expense' | 'income' =
    query.type === 'income' ? 'income' : 'expense';
  const userObjectId = new mongoose.Types.ObjectId(userId);

  let categoryMeta = {
    categoryId: query.categoryId,
    name:
      resolvedType === 'income' ? 'Other Income' : 'Uncategorized Expense',
    type: resolvedType,
    icon: 'tag',
    color: '#64748B',
  };

  const isUncategorized =
    query.categoryId === 'uncategorized_expense' ||
    query.categoryId === 'uncategorized_income';

  if (!isUncategorized) {
    if (!mongoose.isValidObjectId(query.categoryId)) {
      throw new AppError(httpStatus.BAD_REQUEST, 'Invalid category ID');
    }
    const categoryDoc = await Category.findOne({
      _id: query.categoryId,
      userId,
    });
    if (!categoryDoc) {
      throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
    }
    categoryMeta = {
      categoryId: categoryDoc._id.toString(),
      name: categoryDoc.name,
      type: categoryDoc.type,
      icon: categoryDoc.icon || 'tag',
      color: categoryDoc.color || '#64748B',
    };
  }

  const monthKeys: string[] = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    monthKeys.push(shiftMonthStr(selectedMonth, -i));
  }

  const startDate = getUtcPlus6MonthRange(monthKeys[0]).startDate;
  const endDate = getUtcPlus6MonthRange(selectedMonth).endDate;

  const txFilter: Record<string, unknown> = {
    userId: userObjectId,
    txDate: { $gte: startDate, $lte: endDate },
    txType:
      categoryMeta.type === 'income'
        ? 'income'
        : { $in: EXPENSE_TX_TYPES },
  };

  if (isUncategorized) {
    txFilter.$or = [{ categoryId: { $exists: false } }, { categoryId: null }];
  } else {
    txFilter.categoryId = new mongoose.Types.ObjectId(query.categoryId);
  }

  const matchingTransactions = await Transaction.find(txFilter)
    .populate('accountId', 'name type color currency')
    .populate('toAccountId', 'name type color currency')
    .populate('categoryId', 'name type icon color')
    .populate('personId', 'name phone note netBalance')
    .sort({ txDate: -1, createdAt: -1 });

  const parentExpenseIds = matchingTransactions
    .filter(
      (tx) =>
        EXPENSE_TX_TYPES.includes(tx.txType) &&
        tx.txType !== 'expense_allocation'
    )
    .map((tx) => tx._id);

  const allocationOffsetMap = new Map<string, number>();
  if (parentExpenseIds.length > 0) {
    const childAllocations = await Transaction.find({
      userId: userObjectId,
      parentTxId: { $in: parentExpenseIds },
    });
    for (const child of childAllocations) {
      if (child.parentTxId) {
        const key = child.parentTxId.toString();
        allocationOffsetMap.set(
          key,
          (allocationOffsetMap.get(key) ?? 0) + child.amount
        );
      }
    }
  }

  const monthTotalMap = new Map<string, number>();
  for (const m of monthKeys) {
    monthTotalMap.set(m, 0);
  }

  const selectedMonthTransactions = [];

  for (const tx of matchingTransactions) {
    const monthKey = getUtcPlus6MonthKey(tx.txDate);
    if (!monthTotalMap.has(monthKey)) {
      continue;
    }
    let effective = 0;
    if (categoryMeta.type === 'income') {
      effective = Math.max(0, tx.amount - (tx.feeAmount || 0));
    } else {
      const childOffset =
        tx.txType !== 'expense_allocation'
          ? (allocationOffsetMap.get(tx._id.toString()) ?? 0)
          : 0;
      effective = Math.max(0, tx.amount + (tx.feeAmount || 0) - childOffset);
    }

    monthTotalMap.set(
      monthKey,
      (monthTotalMap.get(monthKey) ?? 0) + effective
    );

    if (monthKey === selectedMonth) {
      selectedMonthTransactions.push(tx);
    }
  }

  return {
    category: categoryMeta,
    selectedMonth,
    selectedMonthTotal: roundTwo(monthTotalMap.get(selectedMonth) ?? 0),
    monthlySeries: monthKeys.map((month) => ({
      month,
      label: formatMonthShortLabel(month),
      total: roundTwo(monthTotalMap.get(month) ?? 0),
    })),
    transactions: selectedMonthTransactions,
  };
};

export const AnalyticsServices = {
  getAnalyticsSummary,
  getCategoryTrend,
};
