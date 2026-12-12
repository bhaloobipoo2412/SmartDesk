import mongoose from 'mongoose';

const { Schema } = mongoose;

const BookingSchema = new Schema(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    deskId: { type: String, required: true, index: true },
    deskCode: { type: String, required: true },
    zone: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    userRoleTitle: { type: String, required: true },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    timeSlot: {
      type: String,
      enum: [
        'Full Day (09:00 - 18:00)',
        'Morning (09:00 - 13:00)',
        'Afternoon (13:00 - 18:00)',
      ],
      default: 'Full Day (09:00 - 18:00)',
    },
    status: {
      type: String,
      enum: ['Booked', 'Checked-In (On-Site)', 'Cancelled'],
      default: 'Booked',
      index: true,
    },
    qrToken: { type: String, required: true },
    qrGeneratedAt: { type: Number, required: true },
    checkedInAt: { type: String },
  },
  { timestamps: true }
);

// Prevent double-booking the same desk on the same date when active
BookingSchema.index(
  { deskId: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Booked', 'Checked-In (On-Site)'] } },
  }
);

// Enforce max 1 active desk per employee per day
BookingSchema.index(
  { userId: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Booked', 'Checked-In (On-Site)'] } },
  }
);

export const BookingModel =
  mongoose.models.Booking || mongoose.model('Booking', BookingSchema);
