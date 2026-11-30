import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { AccountServices } from './account.service';

const listAccounts = catchAsync(async (req: Request, res: Response) => {
  const includeArchived = req.query.includeArchived === 'true';
  const accounts = await AccountServices.listAccounts(
    req.user.userId,
    includeArchived
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Accounts fetched successfully',
    data: accounts,
  });
});

const getAccount = catchAsync(async (req: Request, res: Response) => {
  const account = await AccountServices.getAccountById(
    req.user.userId,
    req.params.id
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Account fetched successfully',
    data: account,
  });
});

const createAccount = catchAsync(async (req: Request, res: Response) => {
  const account = await AccountServices.createAccount(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Account created successfully',
    data: account,
  });
});

const updateAccount = catchAsync(async (req: Request, res: Response) => {
  const account = await AccountServices.updateAccount(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Account updated successfully',
    data: account,
  });
});

const archiveAccount = catchAsync(async (req: Request, res: Response) => {
  const isArchived =
    typeof req.body?.isArchived === 'boolean' ? req.body.isArchived : true;
  const account = await AccountServices.archiveAccount(
    req.user.userId,
    req.params.id,
    isArchived
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Account archive state updated successfully',
    data: account,
  });
});

const deleteAccount = catchAsync(async (req: Request, res: Response) => {
  await AccountServices.deleteAccount(req.user.userId, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Account deleted successfully',
    data: null,
  });
});

const adjustBalance = catchAsync(async (req: Request, res: Response) => {
  const result = await AccountServices.adjustAccountBalance(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Account balance adjusted successfully',
    data: result,
  });
});

export const AccountController = {
  listAccounts,
  getAccount,
  createAccount,
  updateAccount,
  archiveAccount,
  deleteAccount,
  adjustBalance,
};
