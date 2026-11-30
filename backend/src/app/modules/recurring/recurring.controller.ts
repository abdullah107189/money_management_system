import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { RecurringServices } from './recurring.service';

const listRecurringPlans = catchAsync(async (req: Request, res: Response) => {
  const plans = await RecurringServices.listRecurringPlans(req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Recurring plans fetched successfully',
    data: plans,
  });
});

const createRecurringPlan = catchAsync(async (req: Request, res: Response) => {
  const plan = await RecurringServices.createRecurringPlan(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Recurring plan created successfully',
    data: plan,
  });
});

const updateRecurringPlan = catchAsync(async (req: Request, res: Response) => {
  const plan = await RecurringServices.updateRecurringPlan(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Recurring plan updated successfully',
    data: plan,
  });
});

const toggleRecurringPlan = catchAsync(async (req: Request, res: Response) => {
  const plan = await RecurringServices.toggleRecurringPlan(
    req.user.userId,
    req.params.id
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Recurring plan toggled successfully',
    data: plan,
  });
});

const deleteRecurringPlan = catchAsync(async (req: Request, res: Response) => {
  await RecurringServices.deleteRecurringPlan(req.user.userId, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Recurring plan deleted successfully',
    data: null,
  });
});

const processDueRecurringPlans = catchAsync(
  async (req: Request, res: Response) => {
    const result = await RecurringServices.processDueRecurringPlans(
      req.user.userId
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Due recurring plans processed successfully',
      data: result,
    });
  }
);

export const RecurringController = {
  listRecurringPlans,
  createRecurringPlan,
  updateRecurringPlan,
  toggleRecurringPlan,
  deleteRecurringPlan,
  processDueRecurringPlans,
};
