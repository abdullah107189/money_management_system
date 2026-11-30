import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { AnalyticsServices } from './analytics.service';

const getSummary = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as unknown as {
    month?: string;
    startDate?: Date;
    endDate?: Date;
  };
  const summary = await AnalyticsServices.getAnalyticsSummary(
    req.user.userId,
    query
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Analytics summary fetched successfully',
    data: summary,
  });
});

const getCategoryTrend = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as unknown as {
    categoryId: string;
    type?: 'expense' | 'income';
    month?: string;
    months?: number;
  };
  const trend = await AnalyticsServices.getCategoryTrend(
    req.user.userId,
    query
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Category trend fetched successfully',
    data: trend,
  });
});

export const AnalyticsController = {
  getSummary,
  getCategoryTrend,
};
