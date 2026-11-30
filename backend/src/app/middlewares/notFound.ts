import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import AppError from '../errorHelpers/AppError';

export const notFound = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(
    new AppError(
      httpStatus.NOT_FOUND,
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
};
