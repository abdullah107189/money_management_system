import httpStatus from 'http-status-codes';
import AppError from '../../errorHelpers/AppError';
import Transaction from '../transaction/transaction.model';
import { CategoryType } from './category.interface';
import Category from './category.model';

interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

interface UpdateCategoryInput {
  name?: string;
  type?: CategoryType;
  icon?: string;
  color?: string;
}

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureUniqueCategory = async (
  userId: string,
  type: CategoryType,
  name: string,
  excludeId?: string
): Promise<void> => {
  const query: Record<string, unknown> = {
    userId,
    type,
    name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i'),
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  const existing = await Category.findOne(query);
  if (existing) {
    throw new AppError(
      httpStatus.CONFLICT,
      `A ${type} category with this name already exists`
    );
  }
};

const listCategories = async (userId: string, type?: CategoryType) => {
  const filter: Record<string, unknown> = { userId };
  if (type) {
    filter.type = type;
  }
  return Category.find(filter).sort({ isCustom: 1, name: 1 });
};

const createCategory = async (userId: string, input: CreateCategoryInput) => {
  await ensureUniqueCategory(userId, input.type, input.name);
  return Category.create({
    userId,
    name: input.name.trim(),
    type: input.type,
    icon: input.icon,
    color: input.color,
    isCustom: true,
  });
};

const updateCategory = async (
  userId: string,
  categoryId: string,
  input: UpdateCategoryInput
) => {
  const existing = await Category.findOne({ _id: categoryId, userId });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
  }

  const nextType = input.type ?? existing.type;
  const nextName = input.name?.trim() ?? existing.name;
  await ensureUniqueCategory(userId, nextType, nextName, categoryId);

  const updateData: UpdateCategoryInput = {
    ...input,
    ...(input.name !== undefined ? { name: nextName } : {}),
  };

  const category = await Category.findOneAndUpdate(
    { _id: categoryId, userId },
    { $set: updateData },
    { new: true, runValidators: true }
  );
  if (!category) {
    throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
  }
  return category;
};

const deleteCategory = async (userId: string, categoryId: string) => {
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    throw new AppError(httpStatus.NOT_FOUND, 'Category not found');
  }

  await Transaction.updateMany(
    { userId, categoryId },
    { $unset: { categoryId: 1 } }
  );

  await Category.deleteOne({ _id: categoryId, userId });
};

export const CategoryServices = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
