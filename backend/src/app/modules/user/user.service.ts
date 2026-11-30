import httpStatus from 'http-status-codes';
import AppError from '../../errorHelpers/AppError';
import { ROLE } from './user.interface';
import User from './user.model';

const formatUserDoc = (user: {
  _id: unknown;
  name: string;
  email: string;
  role: ROLE;
  isBlocked: boolean;
  createdAt?: Date;
}) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  isBlocked: user.isBlocked,
  createdAt: user.createdAt,
});

const getMe = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }
  return formatUserDoc(user);
};

const updateMe = async (userId: string, name: string) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { name } },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }
  return formatUserDoc(user);
};

const listAllUsers = async () => {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map(formatUserDoc);
};

const updateUserRole = async (targetUserId: string, role: ROLE) => {
  const user = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { role }, $inc: { tokenVersion: 1 } },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }
  return formatUserDoc(user);
};

const setUserBlocked = async (
  adminUserId: string,
  targetUserId: string,
  isBlocked: boolean
) => {
  if (adminUserId === targetUserId && isBlocked) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'You cannot block your own account'
    );
  }
  const user = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { isBlocked }, $inc: { tokenVersion: 1 } },
    { new: true }
  );
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }
  return formatUserDoc(user);
};

export const UserServices = {
  getMe,
  updateMe,
  listAllUsers,
  updateUserRole,
  setUserBlocked,
};
