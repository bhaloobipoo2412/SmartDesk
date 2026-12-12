export type UserRole = 'admin' | 'employee';
export type WorkMode = 'onsite' | 'remote' | 'leave';
export type DeskZone =
  | 'Engineering Pod'
  | 'Quiet Focus Zone'
  | 'Creative Lounge'
  | 'Executive Window Desks';

export type BookingStatus = 'Booked' | 'Checked-In (On-Site)' | 'Cancelled';
export type TimeSlot =
  | 'Full Day (09:00 - 18:00)'
  | 'Morning (09:00 - 13:00)'
  | 'Afternoon (13:00 - 18:00)';

export type LeaveType = 'Annual Leave' | 'Sick Leave' | 'Work From Home (WFH)';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export type NavSection =
  | 'dashboard'
  | 'floor-plan'
  | 'qr-entry'
  | 'leave-tracker'
  | 'standup-feed';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  workMode: WorkMode;
}

export interface DeskItem {
  deskId: string;
  code: string;
  zone: DeskZone;
  row: number;
  col: number;
  amenities: string[];
  hasDualMonitor: boolean;
  isStandingDesk: boolean;
  status: 'active' | 'maintenance';
}

export interface BookingItem {
  bookingId: string;
  deskId: string;
  deskCode: string;
  zone: DeskZone;
  userId: string;
  userName: string;
  userRoleTitle: string;
  date: string;
  timeSlot: TimeSlot;
  status: BookingStatus;
  qrToken: string;
  qrGeneratedAt: number;
  checkedInAt?: string;
}

export interface LeaveRequestItem {
  leaveId: string;
  userId: string;
  userName: string;
  department: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface StandupLogItem {
  standupId: string;
  userId: string;
  userName: string;
  userRoleTitle: string;
  department: string;
  date: string;
  yesterday: string;
  today: string;
  blockers: string;
  submittedAt: string;
}

export interface GateScanLogItem {
  logId: string;
  bookingId: string;
  deskCode: string;
  userId: string;
  userName: string;
  gate: string;
  scannedAt: string;
  result: 'Verified' | 'Rejected';
  note: string;
}

export interface AnalyticsPayload {
  kpis: {
    totalSeats: number;
    bookedToday: number;
    checkedInToday: number;
    liveOccupancyPct: number;
    bookedPct: number;
    noShowRatePct: number;
    pendingLeaves: number;
    totalStaff: number;
  };
  weeklyOccupancy: Array<{
    day: string;
    bookedCapacity: number;
    actualCheckIns: number;
    capacityLimit: number;
  }>;
  hourlyUtilization: Array<{
    hour: string;
    bookedCapacity: number;
    actualCheckIns: number;
  }>;
  hybridDistribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  zoneBreakdown: Array<{
    zone: DeskZone;
    total: number;
    occupied: number;
    checkedIn: number;
  }>;
}

export interface AiStandupDigest {
  date: string;
  entryCount: number;
  generatedAt: string;
  model: string;
  digest: {
    executiveOverview: string;
    keyWins: string[];
    urgentBlockers: string[];
    recommendedActions: string[];
  };
}
