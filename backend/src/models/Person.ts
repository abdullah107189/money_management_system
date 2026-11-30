import mongoose, { Document, Schema } from 'mongoose';

export interface IPerson extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  phone?: string;
  note?: string;
  netBalance: number;
  createdAt: Date;
}

const personSchema = new Schema<IPerson>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
    },
    netBalance: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Person = mongoose.model<IPerson>('Person', personSchema);

