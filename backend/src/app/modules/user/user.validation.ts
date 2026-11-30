import { z } from 'zod';
import { ROLE } from './user.interface';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId format');

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
});

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(ROLE),
});

export const toggleBlockUserSchema = z.object({
  isBlocked: z.boolean(),
});
