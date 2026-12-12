import mongoose, { Schema, Document } from 'mongoose';

export interface IStandupLog extends Document {
  standupId: string;
  userId: string;
  userName: string;
  userRoleTitle: string;
  department: string;
  date: string; // YYYY-MM-DD
  yesterday: string;
  today: string;
  blockers: string;
  submittedAt: string;
  createdAt: Date;
  updatedAt: Date;
}

const StandupLogSchema = new Schema<IStandupLog>(
  {
    standupId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    userRoleTitle: { type: String, required: true },
    department: { type: String, required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    yesterday: { type: String, required: true, trim: true, maxlength: 1000 },
    today: { type: String, required: true, trim: true, maxlength: 1000 },
    blockers: { type: String, default: 'None', trim: true, maxlength: 600 },
    submittedAt: { type: String, required: true },
  },
  { timestamps: true }
);

StandupLogSchema.index({ date: 1, userId: 1 });

export const StandupLogModel =
  mongoose.models.StandupLog ||
  mongoose.model<IStandupLog>('StandupLog', StandupLogSchema);
