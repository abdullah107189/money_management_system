import { Request, Response } from 'express';
import * as accountService from '../services/account.service';
import { asyncHandler } from '../utils/asyncHandler';

export const listAccounts = asyncHandler(
  async (req: Request, res: Response) => {
    const includeArchived = req.query.includeArchived === 'true';
    const accounts = await accountService.listAccounts(
      req.userId!,
      includeArchived
    );
    res.status(200).json({
      success: true,
      data: accounts,
    });
  }
);

export const getAccount = asyncHandler(async (req: Request, res: Response) => {
  const account = await accountService.getAccountById(
    req.userId!,
    req.params.id
  );
  res.status(200).json({
    success: true,
    data: account,
  });
});

export const createAccount = asyncHandler(
  async (req: Request, res: Response) => {
    const account = await accountService.createAccount(req.userId!, req.body);
    res.status(201).json({
      success: true,
      data: account,
    });
  }
);

export const updateAccount = asyncHandler(
  async (req: Request, res: Response) => {
    const account = await accountService.updateAccount(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: account,
    });
  }
);

export const archiveAccount = asyncHandler(
  async (req: Request, res: Response) => {
    const isArchived =
      typeof req.body?.isArchived === 'boolean' ? req.body.isArchived : true;
    const account = await accountService.archiveAccount(
      req.userId!,
      req.params.id,
      isArchived
    );
    res.status(200).json({
      success: true,
      data: account,
    });
  }
);

export const deleteAccount = asyncHandler(
  async (req: Request, res: Response) => {
    await accountService.deleteAccount(req.userId!, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  }
);

export const adjustBalance = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await accountService.adjustAccountBalance(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

