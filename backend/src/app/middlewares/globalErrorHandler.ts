import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import AppError from '../errorHelpers/AppError';

interface MongoDuplicateKeyError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

export const globalErrorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const details = err.errors.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    const readableMessage = details[0]?.message || 'Validation failed';
    res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: readableMessage,
      details,
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: 'Database validation failed',
      details,
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(httpStatus.BAD_REQUEST).json({
      success: false,
      message: `Invalid ${err.path}: ${String(err.value)}`,
    });
    return;
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    res.status(httpStatus.UNAUTHORIZED).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
    return;
  }

  const mongoError = err as MongoDuplicateKeyError;
  if (mongoError.code === 11000) {
    const duplicateFields = mongoError.keyValue
      ? Object.keys(mongoError.keyValue).join(', ')
      : 'field';
    res.status(httpStatus.CONFLICT).json({
      success: false,
      message: `Duplicate value for ${duplicateFields}`,
    });
    return;
  }

  res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};
