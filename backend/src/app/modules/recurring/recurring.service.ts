import httpStatus from 'http-status-codes';
import AppError from '../../errorHelpers/AppError';
import Account from '../account/account.model';
import Category from '../category/category.model';
import { TransactionType } from '../transaction/transaction.interface';
import { TransactionServices } from '../transaction/transaction.service';
import { RecurringFrequency } from './recurring.interface';
import RecurringPlan from './recurring.model';

interface CreateRecurringInput {
  title: string;
  txType: TransactionType;
  amount: number;
  accountId: string;
  categoryId?: string;
  frequency: RecurringFrequency;
  nextRunDate: Date;
  isActive: boolean;
  parentTxId?: string;
}

interface UpdateRecurringInput {
  title?: string;
  txType?: TransactionType;
  amount?: number;
  accountId?: string;
  categoryId?: string | null;
  frequency?: RecurringFrequency;
  nextRunDate?: Date;
  isActive?: boolean;
}

const advanceRunDate = (
  currentDate: Date,
  frequency: RecurringFrequency
): Date => {
  const next = new Date(currentDate.getTime());
  switch (frequency) {
    case 'daily':
      next.setUTCDate(next.getUTCDate() + 1);
      break;
    case 'weekly':
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case 'monthly':
      next.setUTCMonth(next.getUTCMonth() + 1);
      break;
    case 'yearly':
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      break;
  }
  return next;
};

const listRecurringPlans = async (userId: string) => {
  return RecurringPlan.find({ userId })
    .populate('accountId', 'name type color currency')
    .populate('categoryId', 'name type icon color')
    .sort({ nextRunDate: 1 });
};

const createRecurringPlan = async (
  userId: string,
  input: CreateRecurringInput
) => {
  const account = await Account.findOne({ _id: input.accountId, userId });
  if (!account) {
    throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
  }

  if (input.categoryId) {
    const category = await Category.findOne({ _id: input.categoryId, userId });
    if (!category) {
      throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
    }
  }

  const plan = await RecurringPlan.create({
    userId,
    title: input.title,
    txType: input.txType,
    amount: input.amount,
    accountId: input.accountId,
    categoryId: input.categoryId,
    frequency: input.frequency,
    nextRunDate: input.nextRunDate,
    isActive: input.isActive,
    parentTxId: input.parentTxId,
  });

  return RecurringPlan.findById(plan._id)
    .populate('accountId', 'name type color currency')
    .populate('categoryId', 'name type icon color');
};

const updateRecurringPlan = async (
  userId: string,
  planId: string,
  input: UpdateRecurringInput
) => {
  if (input.accountId) {
    const account = await Account.findOne({ _id: input.accountId, userId });
    if (!account) {
      throw new AppError(httpStatus.NOT_FOUND, 'Account not found');
    }
  }

  if (input.categoryId) {
    const category = await Category.findOne({ _id: input.categoryId, userId });
    if (!category) {
      throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
    }
  }

  const updatePayload: Record<string, unknown> = {};
  const unsetPayload: Record<string, 1> = {};

  if (input.title !== undefined) updatePayload.title = input.title;
  if (input.txType !== undefined) updatePayload.txType = input.txType;
  if (input.amount !== undefined) updatePayload.amount = input.amount;
  if (input.accountId !== undefined) updatePayload.accountId = input.accountId;
  if (input.frequency !== undefined) updatePayload.frequency = input.frequency;
  if (input.nextRunDate !== undefined) updatePayload.nextRunDate = input.nextRunDate;
  if (input.isActive !== undefined) updatePayload.isActive = input.isActive;

  if (input.categoryId === null) {
    unsetPayload.categoryId = 1;
  } else if (input.categoryId !== undefined) {
    updatePayload.categoryId = input.categoryId;
  }

  const updateQuery: Record<string, unknown> = {};
  if (Object.keys(updatePayload).length > 0) {
    updateQuery.$set = updatePayload;
  }
  if (Object.keys(unsetPayload).length > 0) {
    updateQuery.$unset = unsetPayload;
  }

  const updated = await RecurringPlan.findOneAndUpdate(
    { _id: planId, userId },
    updateQuery,
    { new: true, runValidators: true }
  )
    .populate('accountId', 'name type color currency')
    .populate('categoryId', 'name type icon color');

  if (!updated) {
    throw new AppError(httpStatus.NOT_FOUND, 'Recurring plan not found');
  }

  return updated;
};

const toggleRecurringPlan = async (userId: string, planId: string) => {
  const plan = await RecurringPlan.findOne({ _id: planId, userId });
  if (!plan) {
    throw new AppError(httpStatus.NOT_FOUND, 'Recurring plan not found');
  }

  plan.isActive = !plan.isActive;
  await plan.save();

  return RecurringPlan.findById(plan._id)
    .populate('accountId', 'name type color currency')
    .populate('categoryId', 'name type icon color');
};

const deleteRecurringPlan = async (userId: string, planId: string) => {
  const deleted = await RecurringPlan.findOneAndDelete({
    _id: planId,
    userId,
  });
  if (!deleted) {
    throw new AppError(httpStatus.NOT_FOUND, 'Recurring plan not found');
  }
};

const processDueRecurringPlans = async (userId: string) => {
  const now = new Date();
  const duePlans = await RecurringPlan.find({
    userId,
    isActive: true,
    nextRunDate: { $lte: now },
  });

  const createdTransactions: unknown[] = [];
  const maxOccurrencesPerPlan = 120;

  for (const plan of duePlans) {
    let iterations = 0;
    while (plan.nextRunDate <= now && iterations < maxOccurrencesPerPlan) {
      const tx = await TransactionServices.createTransaction(userId, {
        txType: plan.txType,
        amount: plan.amount,
        feeAmount: 0,
        accountId: plan.accountId.toString(),
        categoryId: plan.categoryId?.toString(),
        parentTxId: plan.parentTxId?.toString(),
        note: plan.title,
        txDate: new Date(plan.nextRunDate.getTime()),
        paymentDetails: {
          method: 'recurring',
          extraMeta: {
            recurringPlanId: plan._id.toString(),
          },
        },
      });
      if (tx) {
        createdTransactions.push(tx);
      }
      plan.nextRunDate = advanceRunDate(plan.nextRunDate, plan.frequency);
      iterations += 1;
    }
    await plan.save();
  }

  return {
    processedCount: createdTransactions.length,
    createdTransactions,
  };
};

export const RecurringServices = {
  listRecurringPlans,
  createRecurringPlan,
  updateRecurringPlan,
  toggleRecurringPlan,
  deleteRecurringPlan,
  processDueRecurringPlans,
};
