import { Request, Response } from 'express';
import { CategoryType } from '../models/Category';
import * as categoryService from '../services/category.service';
import { asyncHandler } from '../utils/asyncHandler';

export const listCategories = asyncHandler(
  async (req: Request, res: Response) => {
    const type = req.query.type as CategoryType | undefined;
    const categories = await categoryService.listCategories(req.userId!, type);
    res.status(200).json({
      success: true,
      data: categories,
    });
  }
);

export const createCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const category = await categoryService.createCategory(
      req.userId!,
      req.body
    );
    res.status(201).json({
      success: true,
      data: category,
    });
  }
);

export const updateCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const category = await categoryService.updateCategory(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: category,
    });
  }
);

export const deleteCategory = asyncHandler(
  async (req: Request, res: Response) => {
    await categoryService.deleteCategory(req.userId!, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  }
);

