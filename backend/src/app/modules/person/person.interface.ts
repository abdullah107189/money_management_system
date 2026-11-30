import mongoose from 'mongoose';

export interface IPerson {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  phone?: string;
  note?: string;
  netBalance: number;
  createdAt?: Date;
}
