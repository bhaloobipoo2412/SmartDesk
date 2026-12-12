import mongoose from 'mongoose';

const { Schema } = mongoose;

const UserSchema = new Schema(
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
  mongoose.models.User || mongoose.model('User', UserSchema);
