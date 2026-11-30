import httpStatus from 'http-status-codes';
import { envVars } from '../config/env';
import AppError from '../errorHelpers/AppError';
import { AuthJwtPayload } from '../interfaces';
import { IUser } from '../modules/user/user.interface';
import User from '../modules/user/user.model';
import { generateToken, verifyToken } from './jwt';

export const createTokens = (user: Partial<IUser>) => {
  const jwtPayload = {
    userId: user._id ? user._id.toString() : '',
    email: user.email ?? '',
    role: user.role ?? 'user',
    tokenVersion: user.tokenVersion ?? 0,
  };

  const accessToken = generateToken(
    jwtPayload,
    envVars.jwt_secret,
    envVars.jwt_expires
  );
  const refreshToken = generateToken(
    jwtPayload,
    envVars.jwt_refresh_secret,
    envVars.jwt_refresh_expires
  );

  return {
    accessToken,
    refreshToken,
  };
};

export const createNewAccessTokenWithRefreshToken = async (
  refreshToken: string
): Promise<string> => {
  const verifiedRefreshToken = verifyToken(
    refreshToken,
    envVars.jwt_refresh_secret
  ) as AuthJwtPayload;

  const existingUser = await User.findById(verifiedRefreshToken.userId);
  if (!existingUser) {
    throw new AppError(httpStatus.UNAUTHORIZED, 'User account does not exist');
  }

  if (existingUser.isBlocked) {
    throw new AppError(httpStatus.FORBIDDEN, 'User account is blocked');
  }

  if (
    typeof verifiedRefreshToken.tokenVersion === 'number' &&
    verifiedRefreshToken.tokenVersion !== existingUser.tokenVersion
  ) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      'Refresh token has been revoked'
    );
  }

  const jwtPayload = {
    userId: existingUser._id.toString(),
    email: existingUser.email,
    role: existingUser.role,
    tokenVersion: existingUser.tokenVersion,
  };

  return generateToken(
    jwtPayload,
    envVars.jwt_secret,
    envVars.jwt_expires
  );
};
