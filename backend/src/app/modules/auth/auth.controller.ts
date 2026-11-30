import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { envVars } from '../../config/env';
import AppError from '../../errorHelpers/AppError';
import { AuthJwtPayload } from '../../interfaces';
import { catchAsync } from '../../utils/catchAsync';
import { verifyToken } from '../../utils/jwt';
import { sendResponse } from '../../utils/sendResponse';
import { clearAuthCookies, setAuthCookie } from '../../utils/setCookie';
import { AuthServices } from './auth.services';

const register = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.registerUser(req.body);
  setAuthCookie(res, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'User registered successfully',
    data: result,
  });
});

const login = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.loginUser(req.body);
  setAuthCookie(res, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User logged in successfully',
    data: result,
  });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const tokenFromCookie = req.cookies?.refreshToken as string | undefined;
  const tokenFromBody = req.body?.refreshToken as string | undefined;
  const token = tokenFromBody || tokenFromCookie;

  if (!token) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Refresh token is required');
  }

  const result = await AuthServices.getNewAccessToken(token);
  setAuthCookie(res, { accessToken: result.accessToken });
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Access token refreshed successfully',
    data: result,
  });
});

const changePassword = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.changePassword(req.user.userId, req.body);
  setAuthCookie(res, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Password changed successfully',
    data: result,
  });
});

const logout = catchAsync(async (req: Request, res: Response) => {
  let userId: string | undefined;
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : undefined;
  const token = bearer || (req.cookies?.accessToken as string | undefined);
  if (token) {
    try {
      const decoded = verifyToken(token, envVars.jwt_secret) as AuthJwtPayload;
      userId = decoded.userId;
    } catch {
      userId = undefined;
    }
  }

  await AuthServices.logoutUser(userId);
  clearAuthCookies(res);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User logged out successfully',
    data: null,
  });
});

const me = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthServices.getCurrentUser(req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Current user fetched successfully',
    data: { user },
  });
});

export const AuthController = {
  register,
  login,
  refreshToken,
  changePassword,
  logout,
  me,
};
