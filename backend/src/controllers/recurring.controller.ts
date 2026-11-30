import { Request, Response } from 'express';
import * as recurringService from '../services/recurring.service';
import { asyncHandler } from '../utils/asyncHandler';

export const listRecurringPlans = asyncHandler(
  async (req: Request, res: Response) => {
    const plans = await recurringService.listRecurringPlans(req.userId!);
    res.status(200).json({
      success: true,
      data: plans,
    });
  }
);

export const createRecurringPlan = asyncHandler(
  async (req: Request, res: Response) => {
    const plan = await recurringService.createRecurringPlan(
      req.userId!,
      req.body
    );
    res.status(201).json({
      success: true,
      data: plan,
    });
  }
);

export const updateRecurringPlan = asyncHandler(
  async (req: Request, res: Response) => {
    const plan = await recurringService.updateRecurringPlan(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: plan,
    });
  }
);

export const toggleRecurringPlan = asyncHandler(
  async (req: Request, res: Response) => {
    const plan = await recurringService.toggleRecurringPlan(
      req.userId!,
      req.params.id
    );
    res.status(200).json({
      success: true,
      data: plan,
    });
  }
);

export const deleteRecurringPlan = asyncHandler(
  async (req: Request, res: Response) => {
    await recurringService.deleteRecurringPlan(req.userId!, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Recurring plan deleted successfully',
    });
  }
);

export const processDueRecurringPlans = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await recurringService.processDueRecurringPlans(req.userId!);
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

