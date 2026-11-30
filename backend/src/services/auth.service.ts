import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { Account, AccountType } from '../models/Account';
import { Category, CategoryType } from '../models/Category';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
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

const signToken = (userId: string): string => {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ userId }, env.jwtSecret, options);
};

const formatUser = (user: {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  createdAt: Date;
}) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

export const registerUser = async (input: RegisterInput) => {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  await Account.insertMany(
    DEFAULT_ACCOUNTS.map((acc) => ({
      ...acc,
      userId: user._id,
    }))
  );

  await Category.insertMany(
    DEFAULT_CATEGORIES.map((cat) => ({
      ...cat,
      userId: user._id,
    }))
  );

  const token = signToken(user._id.toString());
  return {
    token,
    user: formatUser(user),
  };
};

export const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({ email: input.email });
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user._id.toString());
  return {
    token,
    user: formatUser(user),
  };
};

export const getCurrentUser = async (userId: string) => {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return formatUser(user);
};

