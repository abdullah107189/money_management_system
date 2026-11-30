import mongoose from 'mongoose';

export enum ROLE {
  admin = 'admin',
  user = 'user',
}

export interface IUser {
  _id?: mongoose.Types.ObjectId | string;
  name: string;
  email: string;
  password: string;
  passwordHash?: string;
  role: ROLE;
  isBlocked: boolean;
  tokenVersion: number;
  createdAt?: Date;
}
