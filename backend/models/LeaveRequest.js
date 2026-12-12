import mongoose from 'mongoose';

const { Schema } = mongoose;

const LeaveRequestSchema = new Schema(
  {
    leaveId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    department: { type: String, required: true },
    type: {
      type: String,
      enum: ['Annual Leave', 'Sick Leave', 'Work From Home (WFH)'],
      required: true,
    },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    reviewedBy: { type: String },
    reviewedAt: { type: String },
  },
  { timestamps: true }
);

LeaveRequestSchema.index({ status: 1, startDate: 1 });

export const LeaveRequestModel =
  mongoose.models.LeaveRequest ||
  mongoose.model('LeaveRequest', LeaveRequestSchema);
