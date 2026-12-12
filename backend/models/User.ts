import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'admin' | 'employee';
export type WorkMode = 'onsite' | 'remote' | 'leave';

export interface IUser extends Document {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  workMode: WorkMode;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['admin', 'employee'],
      default: 'employee',
      required: true,
    },
    department: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    avatarInitials: { type: String, required: true, maxlength: 4 },
    workMode: {
      type: String,
      enum: ['onsite', 'remote', 'leave'],
      default: 'onsite',
    },
  },
  { timestamps: true }
);

UserSchema.index({ department: 1, workMode: 1 });

export const UserModel =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
