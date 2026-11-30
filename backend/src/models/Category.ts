import mongoose, { Document, Schema } from 'mongoose';

export const CATEGORY_TYPES = ['income', 'expense'] as const;

export type CategoryType = (typeof CATEGORY_TYPES)[number];

export interface ICategory extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isCustom: boolean;
}

const categorySchema = new Schema<ICategory>(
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
    type: {
      type: String,
      enum: CATEGORY_TYPES,
      required: true,
    },
    icon: {
      type: String,
      required: true,
      default: 'tag',
      trim: true,
    },
    color: {
      type: String,
      required: true,
      default: '#64748B',
      trim: true,
    },
    isCustom: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    timestamps: false,
  }
);

export const Category = mongoose.model<ICategory>('Category', categorySchema);

