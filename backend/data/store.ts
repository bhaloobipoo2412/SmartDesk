import mongoose from 'mongoose';
import { createSignedQrToken } from '../middleware/auth.ts';
import { UserModel, type UserRole, type WorkMode } from '../models/User.ts';
import { DeskModel, type DeskZone } from '../models/Desk.ts';
import { BookingModel, type BookingStatus, type TimeSlot } from '../models/Booking.ts';
import { LeaveRequestModel, type LeaveStatus, type LeaveType } from '../models/LeaveRequest.ts';
import { StandupLogModel } from '../models/StandupLog.ts';

export interface UserRecord {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  workMode: WorkMode;
}

export interface DeskRecord {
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

export interface BookingRecord {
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

export interface LeaveRequestRecord {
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

export interface StandupLogRecord {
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

export interface GateScanLogRecord {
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

export function getDateOffsetISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTimeNowFormatted(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const SEED_USERS: UserRecord[] = [
  {
    userId: 'usr-admin-01',
    name: 'Elena Vance',
    email: 'elena.vance@smartdesk.io',
    role: 'admin',
    department: 'Engineering',
    jobTitle: 'VP of Engineering',
    avatarInitials: 'EV',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-02',
    name: 'Marcus Chen',
    email: 'marcus.chen@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'Senior Staff Engineer',
    avatarInitials: 'MC',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-03',
    name: 'Priya Nair',
    email: 'priya.nair@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'Platform Architect',
    avatarInitials: 'PN',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-04',
    name: 'Lucas Meyer',
    email: 'lucas.meyer@smartdesk.io',
    role: 'employee',
    department: 'Product Design',
    jobTitle: 'Principal Product Designer',
    avatarInitials: 'LM',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-05',
    name: 'Sophia Alverez',
    email: 'sophia.alverez@smartdesk.io',
    role: 'employee',
    department: 'Data Science',
    jobTitle: 'ML Systems Lead',
    avatarInitials: 'SA',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-06',
    name: 'Devon Brooks',
    email: 'devon.brooks@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'Frontend Lead',
    avatarInitials: 'DB',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-07',
    name: 'Hannah Lindqvist',
    email: 'hannah.lindqvist@smartdesk.io',
    role: 'employee',
    department: 'Product',
    jobTitle: 'Group Product Manager',
    avatarInitials: 'HL',
    workMode: 'remote',
  },
  {
    userId: 'usr-emp-08',
    name: 'Tariq Mansour',
    email: 'tariq.mansour@smartdesk.io',
    role: 'employee',
    department: 'Security',
    jobTitle: 'Security Operations Lead',
    avatarInitials: 'TM',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-09',
    name: 'Claire Bennett',
    email: 'claire.bennett@smartdesk.io',
    role: 'employee',
    department: 'People Ops',
    jobTitle: 'Workplace Experience Lead',
    avatarInitials: 'CB',
    workMode: 'remote',
  },
  {
    userId: 'usr-emp-10',
    name: 'Kenji Takahashi',
    email: 'kenji.takahashi@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'Distributed Systems Engineer',
    avatarInitials: 'KT',
    workMode: 'leave',
  },
  {
    userId: 'usr-emp-11',
    name: 'Nadia Kowalski',
    email: 'nadia.kowalski@smartdesk.io',
    role: 'employee',
    department: 'Product Design',
    jobTitle: 'UX Researcher',
    avatarInitials: 'NK',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-12',
    name: 'Gabriel Ortiz',
    email: 'gabriel.ortiz@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'DevOps Engineer',
    avatarInitials: 'GO',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-13',
    name: 'Amara Okafor',
    email: 'amara.okafor@smartdesk.io',
    role: 'employee',
    department: 'Finance',
    jobTitle: 'FP&A Director',
    avatarInitials: 'AO',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-14',
    name: 'Owen Gallagher',
    email: 'owen.gallagher@smartdesk.io',
    role: 'employee',
    department: 'Engineering',
    jobTitle: 'API Reliability Engineer',
    avatarInitials: 'OG',
    workMode: 'remote',
  },
  {
    userId: 'usr-emp-15',
    name: 'Mei-Ling Zhou',
    email: 'meiling.zhou@smartdesk.io',
    role: 'employee',
    department: 'Product',
    jobTitle: 'Staff Technical PM',
    avatarInitials: 'MZ',
    workMode: 'onsite',
  },
  {
    userId: 'usr-emp-16',
    name: 'Victor Sterling',
    email: 'victor.sterling@smartdesk.io',
    role: 'employee',
    department: 'Operations',
    jobTitle: 'Chief of Staff',
    avatarInitials: 'VS',
    workMode: 'onsite',
  },
];

const SEED_DESKS: DeskRecord[] = [
  // Zone 1: Engineering Pod (8 desks: 2 rows x 4 cols)
  { deskId: 'dsk-eng-01', code: 'ENG-01', zone: 'Engineering Pod', row: 1, col: 1, amenities: ['Dual 4K Monitors', 'USB-C Dock', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-eng-02', code: 'ENG-02', zone: 'Engineering Pod', row: 1, col: 2, amenities: ['Dual 4K Monitors', 'USB-C Dock'], hasDualMonitor: true, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-eng-03', code: 'ENG-03', zone: 'Engineering Pod', row: 1, col: 3, amenities: ['Dual 4K Monitors', 'Standing Desk', 'Ethernet 10G'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-eng-04', code: 'ENG-04', zone: 'Engineering Pod', row: 1, col: 4, amenities: ['Ultrawide 38"', 'USB-C Dock', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-eng-05', code: 'ENG-05', zone: 'Engineering Pod', row: 2, col: 1, amenities: ['Dual 4K Monitors', 'USB-C Dock'], hasDualMonitor: true, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-eng-06', code: 'ENG-06', zone: 'Engineering Pod', row: 2, col: 2, amenities: ['Dual 4K Monitors', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-eng-07', code: 'ENG-07', zone: 'Engineering Pod', row: 2, col: 3, amenities: ['Dual 4K Monitors', 'Ethernet 10G'], hasDualMonitor: true, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-eng-08', code: 'ENG-08', zone: 'Engineering Pod', row: 2, col: 4, amenities: ['Dual 4K Monitors', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },

  // Zone 2: Quiet Focus Zone (6 desks: 2 rows x 3 cols)
  { deskId: 'dsk-qfz-01', code: 'QFZ-01', zone: 'Quiet Focus Zone', row: 1, col: 1, amenities: ['Acoustic Booth Partition', '27" Display'], hasDualMonitor: false, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-qfz-02', code: 'QFZ-02', zone: 'Quiet Focus Zone', row: 1, col: 2, amenities: ['Acoustic Booth Partition', 'Dual 27" Displays'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-qfz-03', code: 'QFZ-03', zone: 'Quiet Focus Zone', row: 1, col: 3, amenities: ['Acoustic Partition', 'USB-C Dock'], hasDualMonitor: false, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-qfz-04', code: 'QFZ-04', zone: 'Quiet Focus Zone', row: 2, col: 1, amenities: ['Acoustic Partition', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-qfz-05', code: 'QFZ-05', zone: 'Quiet Focus Zone', row: 2, col: 2, amenities: ['Acoustic Partition', '27" Display'], hasDualMonitor: false, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-qfz-06', code: 'QFZ-06', zone: 'Quiet Focus Zone', row: 2, col: 3, amenities: ['Acoustic Partition', 'Dual 27" Displays'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },

  // Zone 3: Creative Lounge (6 desks: 2 rows x 3 cols)
  { deskId: 'dsk-cre-01', code: 'CRE-01', zone: 'Creative Lounge', row: 1, col: 1, amenities: ['Studio Color Display', 'Wacom Dock', 'Whiteboard'], hasDualMonitor: false, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-cre-02', code: 'CRE-02', zone: 'Creative Lounge', row: 1, col: 2, amenities: ['Studio Color Display', 'Collaboration Table'], hasDualMonitor: false, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-cre-03', code: 'CRE-03', zone: 'Creative Lounge', row: 1, col: 3, amenities: ['32" Pro Display', 'USB-C Dock'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-cre-04', code: 'CRE-04', zone: 'Creative Lounge', row: 2, col: 1, amenities: ['32" Pro Display', 'Lounge Seating'], hasDualMonitor: false, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-cre-05', code: 'CRE-05', zone: 'Creative Lounge', row: 2, col: 2, amenities: ['Dual Display', 'Whiteboard Wall'], hasDualMonitor: true, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-cre-06', code: 'CRE-06', zone: 'Creative Lounge', row: 2, col: 3, amenities: ['Studio Color Display', 'Standing Desk'], hasDualMonitor: false, isStandingDesk: true, status: 'active' },

  // Zone 4: Executive Window Desks (4 desks: 1 row x 4 cols)
  { deskId: 'dsk-exc-01', code: 'EXC-01', zone: 'Executive Window Desks', row: 1, col: 1, amenities: ['Panoramic Skyline View', 'Dual 4K Monitors', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-exc-02', code: 'EXC-02', zone: 'Executive Window Desks', row: 1, col: 2, amenities: ['Panoramic Skyline View', 'Ultrawide 49"', 'Privacy Glass'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
  { deskId: 'dsk-exc-03', code: 'EXC-03', zone: 'Executive Window Desks', row: 1, col: 3, amenities: ['Panoramic Skyline View', 'Dual 4K Monitors'], hasDualMonitor: true, isStandingDesk: false, status: 'active' },
  { deskId: 'dsk-exc-04', code: 'EXC-04', zone: 'Executive Window Desks', row: 1, col: 4, amenities: ['Panoramic Skyline View', 'Video Conf Bar', 'Standing Desk'], hasDualMonitor: true, isStandingDesk: true, status: 'active' },
];

function createSeedBookings(): BookingRecord[] {
  const today = getDateOffsetISO(0);
  const tomorrow = getDateOffsetISO(1);
  const now = Date.now();

  const initial: Array<{
    bookingId: string;
    deskId: string;
    userId: string;
    date: string;
    timeSlot: TimeSlot;
    status: BookingStatus;
    checkedInAt?: string;
  }> = [
    { bookingId: 'BK-2026-101', deskId: 'dsk-exc-01', userId: 'usr-admin-01', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '08:47:12' },
    { bookingId: 'BK-2026-102', deskId: 'dsk-eng-04', userId: 'usr-emp-02', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Booked' },
    { bookingId: 'BK-2026-103', deskId: 'dsk-eng-01', userId: 'usr-emp-03', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '09:04:33' },
    { bookingId: 'BK-2026-104', deskId: 'dsk-eng-02', userId: 'usr-emp-06', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '09:12:49' },
    { bookingId: 'BK-2026-105', deskId: 'dsk-eng-06', userId: 'usr-emp-12', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Booked' },
    { bookingId: 'BK-2026-106', deskId: 'dsk-qfz-01', userId: 'usr-emp-05', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '08:55:08' },
    { bookingId: 'BK-2026-107', deskId: 'dsk-qfz-04', userId: 'usr-emp-08', date: today, timeSlot: 'Morning (09:00 - 13:00)', status: 'Checked-In (On-Site)', checkedInAt: '09:19:41' },
    { bookingId: 'BK-2026-108', deskId: 'dsk-cre-01', userId: 'usr-emp-04', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '09:28:05' },
    { bookingId: 'BK-2026-109', deskId: 'dsk-cre-03', userId: 'usr-emp-11', date: today, timeSlot: 'Afternoon (13:00 - 18:00)', status: 'Booked' },
    { bookingId: 'BK-2026-110', deskId: 'dsk-exc-02', userId: 'usr-emp-16', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '08:38:54' },
    { bookingId: 'BK-2026-111', deskId: 'dsk-exc-03', userId: 'usr-emp-13', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Checked-In (On-Site)', checkedInAt: '09:01:22' },
    { bookingId: 'BK-2026-112', deskId: 'dsk-qfz-06', userId: 'usr-emp-15', date: today, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Booked' },
    // Tomorrow sample reservations
    { bookingId: 'BK-2026-201', deskId: 'dsk-eng-01', userId: 'usr-emp-03', date: tomorrow, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Booked' },
    { bookingId: 'BK-2026-202', deskId: 'dsk-cre-02', userId: 'usr-emp-04', date: tomorrow, timeSlot: 'Full Day (09:00 - 18:00)', status: 'Booked' },
  ];

  return initial.map((item, idx) => {
    const desk = SEED_DESKS.find((d) => d.deskId === item.deskId)!;
    const user = SEED_USERS.find((u) => u.userId === item.userId)!;
    const ts = now - idx * 12000;
    return {
      bookingId: item.bookingId,
      deskId: desk.deskId,
      deskCode: desk.code,
      zone: desk.zone,
      userId: user.userId,
      userName: user.name,
      userRoleTitle: user.jobTitle,
      date: item.date,
      timeSlot: item.timeSlot,
      status: item.status,
      qrToken: createSignedQrToken(item.bookingId, user.userId, ts),
      qrGeneratedAt: ts,
      checkedInAt: item.checkedInAt,
    };
  });
}

function createSeedLeaves(): LeaveRequestRecord[] {
  const today = getDateOffsetISO(0);
  const plus1 = getDateOffsetISO(1);
  const plus2 = getDateOffsetISO(2);
  const plus3 = getDateOffsetISO(3);
  const plus5 = getDateOffsetISO(5);
  const minus1 = getDateOffsetISO(-1);

  return [
    {
      leaveId: 'LV-401',
      userId: 'usr-emp-10',
      userName: 'Kenji Takahashi',
      department: 'Engineering',
      type: 'Annual Leave',
      startDate: minus1,
      endDate: plus2,
      reason: 'Scheduled family travel out of state.',
      status: 'Approved',
      reviewedBy: 'Elena Vance',
      reviewedAt: getDateOffsetISO(-3),
    },
    {
      leaveId: 'LV-402',
      userId: 'usr-emp-07',
      userName: 'Hannah Lindqvist',
      department: 'Product',
      type: 'Work From Home (WFH)',
      startDate: today,
      endDate: plus1,
      reason: 'Deep-focus Q1 roadmap specification drafting.',
      status: 'Approved',
      reviewedBy: 'Elena Vance',
      reviewedAt: minus1,
    },
    {
      leaveId: 'LV-403',
      userId: 'usr-emp-09',
      userName: 'Claire Bennett',
      department: 'People Ops',
      type: 'Work From Home (WFH)',
      startDate: today,
      endDate: today,
      reason: 'Conducting full-day virtual candidate panels.',
      status: 'Approved',
      reviewedBy: 'Elena Vance',
      reviewedAt: minus1,
    },
    {
      leaveId: 'LV-404',
      userId: 'usr-emp-14',
      userName: 'Owen Gallagher',
      department: 'Engineering',
      type: 'Work From Home (WFH)',
      startDate: today,
      endDate: plus1,
      reason: 'On-call incident rotation and home lab hardware maintenance.',
      status: 'Approved',
      reviewedBy: 'Elena Vance',
      reviewedAt: minus1,
    },
    {
      leaveId: 'LV-405',
      userId: 'usr-emp-02',
      userName: 'Marcus Chen',
      department: 'Engineering',
      type: 'Work From Home (WFH)',
      startDate: plus2,
      endDate: plus3,
      reason: 'Architecture RFC writing sprint and async code reviews.',
      status: 'Pending',
    },
    {
      leaveId: 'LV-406',
      userId: 'usr-emp-06',
      userName: 'Devon Brooks',
      department: 'Engineering',
      type: 'Annual Leave',
      startDate: plus3,
      endDate: plus5,
      reason: 'Long weekend trip.',
      status: 'Pending',
    },
    {
      leaveId: 'LV-407',
      userId: 'usr-emp-11',
      userName: 'Nadia Kowalski',
      department: 'Product Design',
      type: 'Sick Leave',
      startDate: plus1,
      endDate: plus1,
      reason: 'Dental procedure recovery.',
      status: 'Pending',
    },
  ];
}

function createSeedStandups(): StandupLogRecord[] {
  const today = getDateOffsetISO(0);
  return [
    {
      standupId: 'ST-901',
      userId: 'usr-emp-02',
      userName: 'Marcus Chen',
      userRoleTitle: 'Senior Staff Engineer',
      department: 'Engineering',
      date: today,
      yesterday: 'Shipped zero-downtime Redis cluster failover patches and reduced API p95 latency by 18%.',
      today: 'Benchmarking WebSocket connection pooling for live desk occupancy streams and reviewing PR #482.',
      blockers: 'Waiting on updated staging TLS certificates from Cloud SecOps before load testing.',
      submittedAt: '09:08',
    },
    {
      standupId: 'ST-902',
      userId: 'usr-emp-03',
      userName: 'Priya Nair',
      userRoleTitle: 'Platform Architect',
      department: 'Engineering',
      date: today,
      yesterday: 'Finalized multi-region MongoDB replica set read-preference strategy and schema migrations.',
      today: 'Pairing with Gabriel to roll out Terraform modules for the EU-West tenant cluster.',
      blockers: 'None',
      submittedAt: '09:14',
    },
    {
      standupId: 'ST-903',
      userId: 'usr-emp-04',
      userName: 'Lucas Meyer',
      userRoleTitle: 'Principal Product Designer',
      department: 'Product Design',
      date: today,
      yesterday: 'Completed accessibility contrast audit and high-density floor plan token refinements.',
      today: 'Leading design critique for the Q2 Kiosk QR Pass mobile wallet view.',
      blockers: 'Need final copy approval from Legal on visitor NDA kiosk screen.',
      submittedAt: '09:22',
    },
    {
      standupId: 'ST-904',
      userId: 'usr-emp-05',
      userName: 'Sophia Alverez',
      userRoleTitle: 'ML Systems Lead',
      department: 'Data Science',
      date: today,
      yesterday: 'Validated weekly seat-demand forecasting model against Q4 badge swipe telemetry (MAPE down to 4.2%).',
      today: 'Deploying updated peak-day prediction endpoint and integrating into executive analytics.',
      blockers: 'None',
      submittedAt: '09:31',
    },
    {
      standupId: 'ST-905',
      userId: 'usr-emp-06',
      userName: 'Devon Brooks',
      userRoleTitle: 'Frontend Lead',
      department: 'Engineering',
      date: today,
      yesterday: 'Eliminated layout shift on Recharts occupancy charts and added keyboard navigation to floor grid.',
      today: 'Implementing optimistic UI updates for desk reservation and instant QR pass refresh.',
      blockers: 'None',
      submittedAt: '09:39',
    },
    {
      standupId: 'ST-906',
      userId: 'usr-emp-08',
      userName: 'Tariq Mansour',
      userRoleTitle: 'Security Operations Lead',
      department: 'Security',
      date: today,
      yesterday: 'Completed SOC2 Type II access-log audit for badge-gate webhooks and rotated staging HMAC keys.',
      today: 'Issuing staging TLS certificates for Marcus and auditing RBAC middleware edge cases.',
      blockers: 'None',
      submittedAt: '09:44',
    },
  ];
}

function createSeedGateLogs(): GateScanLogRecord[] {
  return [
    {
      logId: 'GATE-8801',
      bookingId: 'BK-2026-101',
      deskCode: 'EXC-01',
      userId: 'usr-admin-01',
      userName: 'Elena Vance',
      gate: 'Turnstile A-01 (Main Lobby)',
      scannedAt: '08:47:12',
      result: 'Verified',
      note: 'QR pass validated · Status updated to Checked-In (On-Site)',
    },
    {
      logId: 'GATE-8802',
      bookingId: 'BK-2026-106',
      deskCode: 'QFZ-01',
      userId: 'usr-emp-05',
      userName: 'Sophia Alverez',
      gate: 'Turnstile B-02 (North Wing)',
      scannedAt: '08:55:08',
      result: 'Verified',
      note: 'QR pass validated · Status updated to Checked-In (On-Site)',
    },
    {
      logId: 'GATE-8803',
      bookingId: 'BK-2026-103',
      deskCode: 'ENG-01',
      userId: 'usr-emp-03',
      userName: 'Priya Nair',
      gate: 'Turnstile A-01 (Main Lobby)',
      scannedAt: '09:04:33',
      result: 'Verified',
      note: 'QR pass validated · Status updated to Checked-In (On-Site)',
    },
    {
      logId: 'GATE-8804',
      bookingId: 'BK-2026-108',
      deskCode: 'CRE-01',
      userId: 'usr-emp-04',
      userName: 'Lucas Meyer',
      gate: 'Studio Elevator Gate C',
      scannedAt: '09:28:05',
      result: 'Verified',
      note: 'QR pass validated · Status updated to Checked-In (On-Site)',
    },
  ];
}

class WorkspaceStore {
  public mongoConnected = false;
  public users: UserRecord[] = [...SEED_USERS];
  public desks: DeskRecord[] = [...SEED_DESKS];
  public bookings: BookingRecord[] = createSeedBookings();
  public leaves: LeaveRequestRecord[] = createSeedLeaves();
  public standups: StandupLogRecord[] = createSeedStandups();
  public gateLogs: GateScanLogRecord[] = createSeedGateLogs();

  async init(): Promise<void> {
    const uri = process.env.MONGODB_URI;
    if (!uri || uri.trim().length === 0) {
      this.mongoConnected = false;
      return;
    }

    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
      this.mongoConnected = true;
      await this.seedMongoIfEmpty();
    } catch (err) {
      console.warn('MongoDB unavailable, running with in-memory seeded store:', err instanceof Error ? err.message : err);
      this.mongoConnected = false;
    }
  }

  private async seedMongoIfEmpty(): Promise<void> {
    const userCount = await UserModel.countDocuments();
    if (userCount === 0) {
      await UserModel.insertMany(this.users);
    }
    const deskCount = await DeskModel.countDocuments();
    if (deskCount === 0) {
      await DeskModel.insertMany(this.desks);
    }
    const bookingCount = await BookingModel.countDocuments();
    if (bookingCount === 0) {
      await BookingModel.insertMany(this.bookings);
    }
    const leaveCount = await LeaveRequestModel.countDocuments();
    if (leaveCount === 0) {
      await LeaveRequestModel.insertMany(this.leaves);
    }
    const standupCount = await StandupLogModel.countDocuments();
    if (standupCount === 0) {
      await StandupLogModel.insertMany(this.standups);
    }
  }

  async getAllUsers(): Promise<UserRecord[]> {
    if (this.mongoConnected) {
      return (await UserModel.find().lean()) as unknown as UserRecord[];
    }
    return this.users;
  }

  async getUserById(userId: string): Promise<UserRecord | undefined> {
    if (this.mongoConnected) {
      const doc = await UserModel.findOne({ userId }).lean();
      return doc ? (doc as unknown as UserRecord) : undefined;
    }
    return this.users.find((u) => u.userId === userId);
  }

  async getAllDesks(): Promise<DeskRecord[]> {
    if (this.mongoConnected) {
      return (await DeskModel.find().sort({ zone: 1, row: 1, col: 1 }).lean()) as unknown as DeskRecord[];
    }
    return this.desks;
  }

  async getBookingsByDate(date: string): Promise<BookingRecord[]> {
    if (this.mongoConnected) {
      return (await BookingModel.find({
        date,
        status: { $ne: 'Cancelled' },
      }).lean()) as unknown as BookingRecord[];
    }
    return this.bookings.filter((b) => b.date === date && b.status !== 'Cancelled');
  }

  async getBookingById(bookingId: string): Promise<BookingRecord | undefined> {
    if (this.mongoConnected) {
      const doc = await BookingModel.findOne({ bookingId }).lean();
      return doc ? (doc as unknown as BookingRecord) : undefined;
    }
    return this.bookings.find((b) => b.bookingId === bookingId);
  }

  async createBooking(record: BookingRecord): Promise<BookingRecord> {
    if (this.mongoConnected) {
      await BookingModel.create(record);
      return record;
    }
    this.bookings.push(record);
    return record;
  }

  async updateBooking(
    bookingId: string,
    patch: Partial<BookingRecord>
  ): Promise<BookingRecord | undefined> {
    if (this.mongoConnected) {
      const updated = await BookingModel.findOneAndUpdate(
        { bookingId },
        { $set: patch },
        { new: true }
      ).lean();
      return updated ? (updated as unknown as BookingRecord) : undefined;
    }
    const idx = this.bookings.findIndex((b) => b.bookingId === bookingId);
    if (idx === -1) return undefined;
    this.bookings[idx] = { ...this.bookings[idx], ...patch };
    return this.bookings[idx];
  }

  async getLeaves(): Promise<LeaveRequestRecord[]> {
    if (this.mongoConnected) {
      return (await LeaveRequestModel.find().sort({ startDate: 1 }).lean()) as unknown as LeaveRequestRecord[];
    }
    return [...this.leaves].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  async createLeave(record: LeaveRequestRecord): Promise<LeaveRequestRecord> {
    if (this.mongoConnected) {
      await LeaveRequestModel.create(record);
      return record;
    }
    this.leaves.unshift(record);
    return record;
  }

  async updateLeaveStatus(
    leaveId: string,
    status: LeaveStatus,
    reviewedBy: string
  ): Promise<LeaveRequestRecord | undefined> {
    const reviewedAt = getDateOffsetISO(0);
    if (this.mongoConnected) {
      const updated = await LeaveRequestModel.findOneAndUpdate(
        { leaveId },
        { $set: { status, reviewedBy, reviewedAt } },
        { new: true }
      ).lean();
      if (updated && status === 'Approved') {
        const leave = updated as unknown as LeaveRequestRecord;
        const today = getDateOffsetISO(0);
        if (leave.startDate <= today && leave.endDate >= today) {
          const newMode: WorkMode =
            leave.type === 'Work From Home (WFH)' ? 'remote' : 'leave';
          await UserModel.updateOne({ userId: leave.userId }, { $set: { workMode: newMode } });
        }
      }
      return updated ? (updated as unknown as LeaveRequestRecord) : undefined;
    }

    const idx = this.leaves.findIndex((l) => l.leaveId === leaveId);
    if (idx === -1) return undefined;
    this.leaves[idx] = {
      ...this.leaves[idx],
      status,
      reviewedBy,
      reviewedAt,
    };

    if (status === 'Approved') {
      const leave = this.leaves[idx];
      const today = getDateOffsetISO(0);
      if (leave.startDate <= today && leave.endDate >= today) {
        const uIdx = this.users.findIndex((u) => u.userId === leave.userId);
        if (uIdx !== -1) {
          this.users[uIdx] = {
            ...this.users[uIdx],
            workMode: leave.type === 'Work From Home (WFH)' ? 'remote' : 'leave',
          };
        }
      }
    }

    return this.leaves[idx];
  }

  async getStandupsByDate(date: string): Promise<StandupLogRecord[]> {
    if (this.mongoConnected) {
      return (await StandupLogModel.find({ date }).sort({ createdAt: -1 }).lean()) as unknown as StandupLogRecord[];
    }
    return this.standups.filter((s) => s.date === date);
  }

  async createStandup(record: StandupLogRecord): Promise<StandupLogRecord> {
    if (this.mongoConnected) {
      await StandupLogModel.create(record);
      return record;
    }
    this.standups.unshift(record);
    return record;
  }

  addGateLog(log: GateScanLogRecord): void {
    this.gateLogs.unshift(log);
    if (this.gateLogs.length > 25) {
      this.gateLogs.pop();
    }
  }
}

export const store = new WorkspaceStore();
