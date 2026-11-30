import { model, Schema } from 'mongoose';
import { IPerson } from './person.interface';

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
    versionKey: false,
  }
);

const Person = model<IPerson>('Person', personSchema);
export default Person;
