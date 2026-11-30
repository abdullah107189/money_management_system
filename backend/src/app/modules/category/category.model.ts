import { model, Schema } from 'mongoose';
import { CATEGORY_TYPES, ICategory } from './category.interface';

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
    versionKey: false,
  }
);

const Category = model<ICategory>('Category', categorySchema);
export default Category;
