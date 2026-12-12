import mongoose, { Schema, Document } from 'mongoose';

export type DeskZone =
  | 'Engineering Pod'
  | 'Quiet Focus Zone'
  | 'Creative Lounge'
  | 'Executive Window Desks';

export interface IDesk extends Document {
  deskId: string;
  code: string;
  zone: DeskZone;
  row: number;
  col: number;
  amenities: string[];
  hasDualMonitor: boolean;
  isStandingDesk: boolean;
  status: 'active' | 'maintenance';
  createdAt: Date;
  updatedAt: Date;
}

const DeskSchema = new Schema<IDesk>(
  {
    deskId: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    zone: {
      type: String,
      enum: [
        'Engineering Pod',
        'Quiet Focus Zone',
        'Creative Lounge',
        'Executive Window Desks',
      ],
      required: true,
      index: true,
    },
    row: { type: Number, required: true, min: 1 },
    col: { type: Number, required: true, min: 1 },
    amenities: { type: [String], default: [] },
    hasDualMonitor: { type: Boolean, default: true },
    isStandingDesk: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['active', 'maintenance'],
      default: 'active',
    },
  },
  { timestamps: true }
);

DeskSchema.index({ zone: 1, row: 1, col: 1 });

export const DeskModel =
  mongoose.models.Desk || mongoose.model<IDesk>('Desk', DeskSchema);
