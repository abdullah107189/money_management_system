import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { envVars } from '../config/env';
import AppError from '../errorHelpers/AppError';
import { AuthJwtPayload } from '../interfaces';
import User from '../modules/user/user.model';
import { verifyToken } from '../utils/jwt';

const extractAccessToken = (req: Request): string | undefined => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) {
      return bearer;
    }
  }
  const cookieToken = req.cookies?.accessToken as string | undefined;
  if (cookieToken && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return undefined;
};

export const checkAuth =
  (...authRoles: string[]) =>
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const accessToken = extractAccessToken(req);
      if (!accessToken) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'Authentication token is required'
        );
      }

      const verifiedToken = verifyToken(
        accessToken,
        envVars.jwt_secret
      ) as AuthJwtPayload;

      if (!verifiedToken || !verifiedToken.userId) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'Invalid authentication token'
        );
      }

      const existingUser = await User.findById(verifiedToken.userId);
      if (!existingUser) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'User account does not exist'
        );
      }

      if (existingUser.isBlocked) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          'Your account has been blocked'
        );
      }

      if (
        typeof verifiedToken.tokenVersion === 'number' &&
        verifiedToken.tokenVersion !== existingUser.tokenVersion
      ) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          'Session expired, please sign in again'
        );
      }

      if (authRoles.length > 0 && !authRoles.includes(existingUser.role)) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          'You are not permitted to access this resource'
        );
      }

      req.user = {
        ...verifiedToken,
        userId: existingUser._id.toString(),
        email: existingUser.email,
        role: existingUser.role,
        tokenVersion: existingUser.tokenVersion,
      };
      req.userId = existingUser._id.toString();
      next();
    } catch (error) {
      next(error);
    }
  };
