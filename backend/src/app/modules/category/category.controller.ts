import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { CategoryType } from './category.interface';
import { CategoryServices } from './category.service';

const listCategories = catchAsync(async (req: Request, res: Response) => {
  const type = req.query.type as CategoryType | undefined;
  const categories = await CategoryServices.listCategories(
    req.user.userId,
    type
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Categories fetched successfully',
    data: categories,
  });
});

const createCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await CategoryServices.createCategory(
    req.user.userId,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Category created successfully',
    data: category,
  });
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await CategoryServices.updateCategory(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Category updated successfully',
    data: category,
  });
});

const deleteCategory = catchAsync(async (req: Request, res: Response) => {
  await CategoryServices.deleteCategory(req.user.userId, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Category deleted successfully',
    data: null,
  });
});

export const CategoryController = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
