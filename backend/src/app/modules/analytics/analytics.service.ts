import mongoose from 'mongoose';
import Account from '../account/account.model';
import Person from '../person/person.model';
import { TransactionType } from '../transaction/transaction.interface';
import Transaction from '../transaction/transaction.model';

interface AnalyticsSummaryQuery {
  startDate?: Date;
  endDate?: Date;
}

const EXPENSE_TX_TYPES: TransactionType[] = [
  'expense',
  'recharge',
  'subscription',
  'fee',
  'split_bill',
];

const getDefaultMonthRange = (): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
  );
  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)
  );
  return { startDate, endDate };
};

const getAnalyticsSummary = async (
  userId: string,
  query: AnalyticsSummaryQuery = {}
) => {
  const defaults = getDefaultMonthRange();
  const startDate = query.startDate ?? defaults.startDate;
  const endDate = query.endDate ?? defaults.endDate;
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [accounts, people, periodTransactions, recentTransactions] =
    await Promise.all([
      Account.find({ userId, isArchived: false }),
      Person.find({ userId }),
      Transaction.find({
        userId: userObjectId,
        txDate: { $gte: startDate, $lte: endDate },
      }).populate('categoryId', 'name type icon color'),
      Transaction.find({ userId: userObjectId })
        .populate('accountId', 'name type color currency')
        .populate('toAccountId', 'name type color currency')
        .populate('categoryId', 'name type icon color')
        .populate('personId', 'name phone netBalance')
        .sort({ txDate: -1, createdAt: -1 })
        .limit(5),
    ]);

  const totalNetWorth = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  let totalReceivables = 0;
  let totalPayables = 0;
  for (const person of people) {
    if (person.netBalance > 0) {
      totalReceivables += person.netBalance;
    } else if (person.netBalance < 0) {
      totalPayables += Math.abs(person.netBalance);
    }
  }

  const splitParentIds = periodTransactions
    .filter((tx) => tx.txType === 'split_bill')
    .map((tx) => tx._id);

  const splitChildrenMap = new Map<string, number>();
  if (splitParentIds.length > 0) {
    const splitChildren = await Transaction.find({
      userId: userObjectId,
      parentTxId: { $in: splitParentIds },
    });
    for (const child of splitChildren) {
      if (child.parentTxId) {
        const key = child.parentTxId.toString();
        splitChildrenMap.set(
          key,
          (splitChildrenMap.get(key) ?? 0) + child.amount
        );
      }
    }
  }

  let monthlyIncome = 0;
  let monthlyExpense = 0;

  const categoryTotalsMap = new Map<
    string,
    {
      categoryId: string;
      name: string;
      type: string;
      icon: string;
      color: string;
      total: number;
      count: number;
    }
  >();

  for (const tx of periodTransactions) {
    if (tx.txType === 'income') {
      monthlyIncome += tx.amount;
    } else if (EXPENSE_TX_TYPES.includes(tx.txType)) {
      const splitOffset =
        tx.txType === 'split_bill'
          ? (splitChildrenMap.get(tx._id.toString()) ?? 0)
          : 0;
      const effectiveAmount = Math.max(
        0,
        tx.amount + tx.feeAmount - splitOffset
      );
      monthlyExpense += effectiveAmount;

      if (
        tx.categoryId &&
        typeof tx.categoryId === 'object' &&
        'name' in tx.categoryId
      ) {
        const cat = tx.categoryId as unknown as {
          _id: mongoose.Types.ObjectId;
          name: string;
          type: string;
          icon: string;
          color: string;
        };
        const key = cat._id.toString();
        const existing = categoryTotalsMap.get(key);
        if (existing) {
          existing.total += effectiveAmount;
          existing.count += 1;
        } else {
          categoryTotalsMap.set(key, {
            categoryId: key,
            name: cat.name,
            type: cat.type,
            icon: cat.icon,
            color: cat.color,
            total: effectiveAmount,
            count: 1,
          });
        }
      }
    }

    if (
      tx.txType === 'income' &&
      tx.categoryId &&
      typeof tx.categoryId === 'object' &&
      'name' in tx.categoryId
    ) {
      const cat = tx.categoryId as unknown as {
        _id: mongoose.Types.ObjectId;
        name: string;
        type: string;
        icon: string;
        color: string;
      };
      const key = cat._id.toString();
      const existing = categoryTotalsMap.get(key);
      if (existing) {
        existing.total += tx.amount;
        existing.count += 1;
      } else {
        categoryTotalsMap.set(key, {
          categoryId: key,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          total: tx.amount,
          count: 1,
        });
      }
    }
  }

  const categoryTotals = Array.from(categoryTotalsMap.values()).sort(
    (a, b) => b.total - a.total
  );

  return {
    totalNetWorth,
    netWorthIncludingDebts: totalNetWorth + totalReceivables - totalPayables,
    monthlyIncome,
    monthlyExpense,
    categoryTotals,
    totalReceivables,
    totalPayables,
    recentTransactions,
    period: {
      startDate,
      endDate,
    },
  };
};

export const AnalyticsServices = {
  getAnalyticsSummary,
};
