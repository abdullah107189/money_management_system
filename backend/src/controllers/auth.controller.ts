import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerUser(req.body);
  res.status(201).json({
    success: true,
    data: result,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.userId) {
    throw new AppError('Unauthorized', 401);
  }
  const user = await authService.getCurrentUser(req.userId);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

