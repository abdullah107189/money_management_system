import { Request, Response } from 'express';
import * as analyticsService from '../services/analytics.service';
import { asyncHandler } from '../utils/asyncHandler';

export const getSummary = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as {
    startDate?: Date;
    endDate?: Date;
  };
  const summary = await analyticsService.getAnalyticsSummary(
    req.userId!,
    query
  );
  res.status(200).json({
    success: true,
    data: summary,
  });
});

