import { model, Schema } from 'mongoose';
import { IUser, ROLE } from './user.interface';

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: false,
      select: false,
    },
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLE),
      required: true,
      default: ROLE.user,
    },
    isBlocked: {
      type: Boolean,
      required: true,
      default: false,
    },
    tokenVersion: {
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

const User = model<IUser>('User', userSchema);
export default User;
