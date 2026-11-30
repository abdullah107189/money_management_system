import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { UserServices } from './user.service';

const getMe = catchAsync(async (req: Request, res: Response) => {
  const user = await UserServices.getMe(req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User profile fetched successfully',
    data: { user },
  });
});

const updateMe = catchAsync(async (req: Request, res: Response) => {
  const user = await UserServices.updateMe(req.user.userId, req.body.name);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User profile updated successfully',
    data: { user },
  });
});

const listAllUsers = catchAsync(async (_req: Request, res: Response) => {
  const users = await UserServices.listAllUsers();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Users fetched successfully',
    data: users,
  });
});

const updateUserRole = catchAsync(async (req: Request, res: Response) => {
  const user = await UserServices.updateUserRole(req.params.id, req.body.role);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User role updated successfully',
    data: user,
  });
});

const setUserBlocked = catchAsync(async (req: Request, res: Response) => {
  const user = await UserServices.setUserBlocked(
    req.user.userId,
    req.params.id,
    req.body.isBlocked
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User block status updated successfully',
    data: user,
  });
});

export const UserController = {
  getMe,
  updateMe,
  listAllUsers,
  updateUserRole,
  setUserBlocked,
};
