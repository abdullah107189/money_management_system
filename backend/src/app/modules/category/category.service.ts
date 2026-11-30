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

const listCategories = async (userId: string, type?: CategoryType) => {
  const filter: Record<string, unknown> = { userId };
  if (type) {
    filter.type = type;
  }
  return Category.find(filter).sort({ isCustom: 1, name: 1 });
};

const createCategory = async (userId: string, input: CreateCategoryInput) => {
  return Category.create({
    userId,
    name: input.name,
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
  const category = await Category.findOneAndUpdate(
    { _id: categoryId, userId },
    { $set: input },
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
