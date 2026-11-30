import httpStatus from 'http-status-codes';
import mongoose from 'mongoose';
import AppError from '../../errorHelpers/AppError';
import { comparePassword, hashPassword } from '../../utils/bcrypt';
import {
  createNewAccessTokenWithRefreshToken,
  createTokens,
} from '../../utils/userTokens';
import { AccountType } from '../account/account.interface';
import Account from '../account/account.model';
import { CategoryType } from '../category/category.interface';
import Category from '../category/category.model';
import { ROLE } from '../user/user.interface';
import User from '../user/user.model';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface ChangePasswordInput {
  oldPassword: string;
  newPassword: string;
}

interface DefaultAccountSeed {
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  color: string;
}

interface DefaultCategorySeed {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isCustom: boolean;
}

const DEFAULT_ACCOUNTS: DefaultAccountSeed[] = [
  {
    name: 'Cash',
    type: 'cash',
    balance: 0,
    currency: 'BDT',
    color: '#10B981',
  },
  {
    name: 'bKash',
    type: 'mobile_banking',
    balance: 0,
    currency: 'BDT',
    color: '#E11D48',
  },
  {
    name: 'Bank',
    type: 'bank',
    balance: 0,
    currency: 'BDT',
    color: '#2563EB',
  },
];

const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#F97316', isCustom: false },
  { name: 'Groceries', type: 'expense', icon: 'shopping-cart', color: '#22C55E', isCustom: false },
  { name: 'Transport', type: 'expense', icon: 'car', color: '#3B82F6', isCustom: false },
  { name: 'Bills & Utilities', type: 'expense', icon: 'zap', color: '#EAB308', isCustom: false },
  { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#EC4899', isCustom: false },
  { name: 'Health', type: 'expense', icon: 'heart-pulse', color: '#EF4444', isCustom: false },
  { name: 'Entertainment', type: 'expense', icon: 'film', color: '#8B5CF6', isCustom: false },
  { name: 'Recharge', type: 'expense', icon: 'smartphone', color: '#06B6D4', isCustom: false },
  { name: 'Subscription', type: 'expense', icon: 'repeat', color: '#6366F1', isCustom: false },
  { name: 'Other Expense', type: 'expense', icon: 'tag', color: '#64748B', isCustom: false },
  { name: 'Salary', type: 'income', icon: 'briefcase', color: '#10B981', isCustom: false },
  { name: 'Business', type: 'income', icon: 'store', color: '#059669', isCustom: false },
  { name: 'Freelance', type: 'income', icon: 'laptop', color: '#0EA5E9', isCustom: false },
  { name: 'Gift', type: 'income', icon: 'gift', color: '#F43F5E', isCustom: false },
  { name: 'Bonus', type: 'income', icon: 'award', color: '#F59E0B', isCustom: false },
  { name: 'Other Income', type: 'income', icon: 'wallet', color: '#64748B', isCustom: false },
];

export const seedDefaultUserData = async (
  userId: mongoose.Types.ObjectId | string
): Promise<void> => {
  const existingAccounts = await Account.countDocuments({ userId });
  if (existingAccounts === 0) {
    await Account.insertMany(
      DEFAULT_ACCOUNTS.map((acc) => ({
        ...acc,
        userId,
      }))
    );
  }

  const existingCategories = await Category.countDocuments({ userId });
  if (existingCategories === 0) {
    await Category.insertMany(
      DEFAULT_CATEGORIES.map((cat) => ({
        ...cat,
        userId,
      }))
    );
  }
};

const formatUser = (user: {
  _id?: mongoose.Types.ObjectId | string;
  name: string;
  email: string;
  role: ROLE;
  createdAt?: Date;
}) => ({
  id: user._id ? user._id.toString() : '',
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const registerUser = async (input: RegisterInput) => {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError(httpStatus.CONFLICT, 'Email is already registered');
  }

  const hashedPassword = await hashPassword(input.password);
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    passwordHash: hashedPassword,
    role: ROLE.user,
    isBlocked: false,
    tokenVersion: 0,
  });

  await seedDefaultUserData(user._id);

  const tokens = createTokens(user);
  return {
    token: tokens.accessToken,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: formatUser(user),
  };
};

const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({ email: input.email }).select(
    '+password +passwordHash'
  );
  if (!user) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      'Invalid email or password'
    );
  }

  if (user.isBlocked) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      'Your account has been blocked. Please contact support.'
    );
  }

  const storedHash = user.password || user.passwordHash || '';
  const isPasswordValid = await comparePassword(input.password, storedHash);
  if (!isPasswordValid) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      'Invalid email or password'
    );
  }

  const tokens = createTokens(user);
  return {
    token: tokens.accessToken,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: formatUser(user),
  };
};

const getNewAccessToken = async (refreshToken: string) => {
  const accessToken = await createNewAccessTokenWithRefreshToken(refreshToken);
  return {
    token: accessToken,
    accessToken,
  };
};

const changePassword = async (
  userId: string,
  input: ChangePasswordInput
) => {
  const user = await User.findById(userId).select('+password +passwordHash');
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }

  const storedHash = user.password || user.passwordHash || '';
  const isValid = await comparePassword(input.oldPassword, storedHash);
  if (!isValid) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      'Current password is incorrect'
    );
  }

  const newHash = await hashPassword(input.newPassword);
  user.password = newHash;
  user.passwordHash = newHash;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  const tokens = createTokens(user);
  return {
    token: tokens.accessToken,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: formatUser(user),
  };
};

const logoutUser = async (userId?: string): Promise<void> => {
  if (!userId) {
    return;
  }
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
};

const getCurrentUser = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }
  return formatUser(user);
};

export const AuthServices = {
  registerUser,
  loginUser,
  getNewAccessToken,
  changePassword,
  logoutUser,
  getCurrentUser,
};
