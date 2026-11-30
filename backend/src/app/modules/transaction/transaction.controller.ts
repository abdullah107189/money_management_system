import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import {
  ListTransactionsFilter,
  TransactionServices,
} from './transaction.service';

const listTransactions = catchAsync(async (req: Request, res: Response) => {
  const filter = req.query as unknown as ListTransactionsFilter;
  const result = await TransactionServices.listTransactions(
    req.user.userId,
    filter
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Transactions fetched successfully',
    data: result,
  });
});

const getTransaction = catchAsync(async (req: Request, res: Response) => {
  const result = await TransactionServices.getTransactionById(
    req.user.userId,
    req.params.id
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Transaction fetched successfully',
    data: result,
  });
});

const createTransaction = catchAsync(async (req: Request, res: Response) => {
  const transaction = await TransactionServices.createTransaction(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Transaction created successfully',
    data: transaction,
  });
});

const updateTransaction = catchAsync(async (req: Request, res: Response) => {
  const transaction = await TransactionServices.updateTransaction(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Transaction updated successfully',
    data: transaction,
  });
});

const deleteTransaction = catchAsync(async (req: Request, res: Response) => {
  await TransactionServices.deleteTransaction(req.user.userId, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Transaction deleted successfully',
    data: null,
  });
});

const allocateFromExpense = catchAsync(async (req: Request, res: Response) => {
  const result = await TransactionServices.allocateFromExpense(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Share allocated successfully',
    data: result,
  });
});

export const TransactionController = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  allocateFromExpense,
};
