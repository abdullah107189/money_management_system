import { Request, Response } from 'express';
import * as transactionService from '../services/transaction.service';
import { asyncHandler } from '../utils/asyncHandler';

export const listTransactions = asyncHandler(
  async (req: Request, res: Response) => {
    const filter = req.query as unknown as transactionService.ListTransactionsFilter;
    const result = await transactionService.listTransactions(
      req.userId!,
      filter
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const getTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await transactionService.getTransactionById(
      req.userId!,
      req.params.id
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const createTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const transaction = await transactionService.createTransaction(
      req.userId!,
      req.body
    );
    res.status(201).json({
      success: true,
      data: transaction,
    });
  }
);

export const updateTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    const transaction = await transactionService.updateTransaction(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: transaction,
    });
  }
);

export const deleteTransaction = asyncHandler(
  async (req: Request, res: Response) => {
    await transactionService.deleteTransaction(req.userId!, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully',
    });
  }
);

