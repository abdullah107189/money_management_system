import { z } from 'zod';
import { CATEGORY_TYPES } from './category.interface';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(60),
  type: z.enum(CATEGORY_TYPES),
  icon: z.string().trim().min(1).max(50).default('tag'),
  color: z.string().trim().min(1).max(30).default('#64748B'),
});

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    type: z.enum(CATEGORY_TYPES).optional(),
    icon: z.string().trim().min(1).max(50).optional(),
    color: z.string().trim().min(1).max(30).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const categoryQuerySchema = z.object({
  type: z.enum(CATEGORY_TYPES).optional(),
});
