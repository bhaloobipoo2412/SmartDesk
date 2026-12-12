import type { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import {
  createSignedQrToken,
  signSessionToken,
  verifySignedQrToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  getDateOffsetISO,
  getTimeNowFormatted,
  store,
  type BookingRecord,
  type LeaveRequestRecord,
  type StandupLogRecord,
} from '../data/store.ts';
import type { TimeSlot } from '../models/Booking.ts';
import type { LeaveStatus, LeaveType } from '../models/LeaveRequest.ts';

const VALID_TIME_SLOTS: TimeSlot[] = [
  'Full Day (09:00 - 18:00)',
  'Morning (09:00 - 13:00)',
  'Afternoon (13:00 - 18:00)',
];

const VALID_LEAVE_TYPES: LeaveType[] = [
  'Annual Leave',
  'Sick Leave',
  'Work From Home (WFH)',
];

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isNonEmptyString(value: unknown, maxLen = 500): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= maxLen
  );
}

export async function switchSession(req: Request, res: Response): Promise<void> {
  const { role } = req.body ?? {};
  const targetRole = role === 'admin' ? 'admin' : 'employee';
  const users = await store.getAllUsers();
  const user =
    users.find((u) => u.role === targetRole) ?? users[0];

  if (!user) {
    res.status(404).json({ error: 'No workspace user found.' });
    return;
  }

  const token = signSessionToken({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    jobTitle: user.jobTitle,
  });

  res.json({ token, user });
}

export async function getFloorPlan(req: AuthenticatedRequest, res: Response): Promise<void> {
  const dateParam = req.query.date;
  const date = isIsoDate(dateParam) ? dateParam : getDateOffsetISO(0);

  const [desks, bookings] = await Promise.all([
    store.getAllDesks(),
    store.getBookingsByDate(date),
  ]);

  res.json({
    date,
    desks,
    bookings,
    currentUserId: req.user?.userId,
  });
}

export async function createBooking(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { deskId, date, timeSlot } = req.body ?? {};
  if (!isNonEmptyString(deskId, 64)) {
    res.status(400).json({ error: 'Valid deskId is required.' });
    return;
  }

  const targetDate = isIsoDate(date) ? date : getDateOffsetISO(0);
  const slot: TimeSlot = VALID_TIME_SLOTS.includes(timeSlot)
    ? timeSlot
    : 'Full Day (09:00 - 18:00)';

  const desks = await store.getAllDesks();
  const desk = desks.find((d) => d.deskId === deskId);
  if (!desk || desk.status !== 'active') {
    res.status(404).json({ error: 'Requested desk is unavailable or in maintenance.' });
    return;
  }

  const activeForDate = await store.getBookingsByDate(targetDate);

  const deskConflict = activeForDate.find((b) => b.deskId === deskId);
  if (deskConflict) {
    res.status(409).json({
      error: `Desk ${desk.code} is already reserved on ${targetDate} by ${deskConflict.userName}.`,
    });
    return;
  }

  const userConflict = activeForDate.find((b) => b.userId === req.user!.userId);
  if (userConflict) {
    res.status(409).json({
      error: `Daily limit reached: You already hold an active reservation (${userConflict.deskCode}) for ${targetDate}. Release it first to switch desks.`,
    });
    return;
  }

  const bookingId = `BK-${Date.now().toString().slice(-6)}`;
  const now = Date.now();
  const qrToken = createSignedQrToken(bookingId, req.user.userId, now);

  const newBooking: BookingRecord = {
    bookingId,
    deskId: desk.deskId,
    deskCode: desk.code,
    zone: desk.zone,
    userId: req.user.userId,
    userName: req.user.name,
    userRoleTitle: req.user.jobTitle,
    date: targetDate,
    timeSlot: slot,
    status: 'Booked',
    qrToken,
    qrGeneratedAt: now,
  };

  await store.createBooking(newBooking);
  res.status(201).json({ booking: newBooking });
}

export async function cancelBooking(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const bookingId = req.params.bookingId;
  if (!isNonEmptyString(bookingId, 64)) {
    res.status(400).json({ error: 'Invalid bookingId.' });
    return;
  }

  const existing = await store.getBookingById(bookingId);
  if (!existing || existing.status === 'Cancelled') {
    res.status(404).json({ error: 'Active booking not found.' });
    return;
  }

  if (existing.userId !== req.user.userId && req.user.role !== 'admin') {
    res.status(403).json({
      error: 'You can only release your own desk reservation unless signed in as Admin/Manager.',
    });
    return;
  }

  const updated = await store.updateBooking(bookingId, { status: 'Cancelled' });
  res.json({ booking: updated });
}

export async function refreshQrToken(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { bookingId } = req.params;
  if (!isNonEmptyString(bookingId, 64)) {
    res.status(400).json({ error: 'Invalid bookingId.' });
    return;
  }

  const booking = await store.getBookingById(bookingId);
  if (!booking || booking.status === 'Cancelled') {
    res.status(404).json({ error: 'Active booking not found.' });
    return;
  }

  if (booking.userId !== req.user.userId && req.user.role !== 'admin') {
    res.status(403).json({ error: 'Cannot refresh QR pass for another employee.' });
    return;
  }

  const now = Date.now();
  const qrToken = createSignedQrToken(booking.bookingId, booking.userId, now);
  const updated = await store.updateBooking(booking.bookingId, {
    qrToken,
    qrGeneratedAt: now,
  });

  res.json({ booking: updated });
}

export async function verifyQrCheckIn(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { qrToken, gate } = req.body ?? {};
  if (!isNonEmptyString(qrToken, 256)) {
    res.status(400).json({ error: 'QR token string is required.' });
    return;
  }

  const gateName = isNonEmptyString(gate, 80)
    ? gate.trim()
    : 'Turnstile A-01 (Main Lobby)';

  const verification = verifySignedQrToken(qrToken.trim());
  if (!verification.valid || !verification.bookingId || !verification.userId) {
    const timeStr = getTimeNowFormatted();
    store.addGateLog({
      logId: `GATE-${Date.now().toString().slice(-4)}`,
      bookingId: 'UNKNOWN',
      deskCode: '—',
      userId: req.user.userId,
      userName: req.user.name,
      gate: gateName,
      scannedAt: timeStr,
      result: 'Rejected',
      note: verification.reason ?? 'Invalid QR token.',
    });
    res.status(400).json({ error: verification.reason ?? 'Invalid QR token.' });
    return;
  }

  const booking = await store.getBookingById(verification.bookingId);
  if (!booking || booking.status === 'Cancelled') {
    res.status(404).json({ error: 'Booking does not exist or was cancelled.' });
    return;
  }

  if (booking.userId !== verification.userId) {
    res.status(403).json({ error: 'QR token identity mismatch.' });
    return;
  }

  const scanTime = getTimeNowFormatted();
  if (booking.status === 'Checked-In (On-Site)') {
    store.addGateLog({
      logId: `GATE-${Date.now().toString().slice(-4)}`,
      bookingId: booking.bookingId,
      deskCode: booking.deskCode,
      userId: booking.userId,
      userName: booking.userName,
      gate: gateName,
      scannedAt: scanTime,
      result: 'Verified',
      note: `Already checked in at ${booking.checkedInAt ?? scanTime} · Re-entry granted`,
    });
    res.json({
      booking,
      alreadyCheckedIn: true,
      gateLogs: store.gateLogs,
    });
    return;
  }

  const updated = await store.updateBooking(booking.bookingId, {
    status: 'Checked-In (On-Site)',
    checkedInAt: scanTime,
  });

  store.addGateLog({
    logId: `GATE-${Date.now().toString().slice(-4)}`,
    bookingId: booking.bookingId,
    deskCode: booking.deskCode,
    userId: booking.userId,
    userName: booking.userName,
    gate: gateName,
    scannedAt: scanTime,
    result: 'Verified',
    note: 'QR pass validated · Status updated to Checked-In (On-Site)',
  });

  res.json({
    booking: updated,
    alreadyCheckedIn: false,
    gateLogs: store.gateLogs,
  });
}

export async function getGateLogs(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ gateLogs: store.gateLogs });
}

export async function getLeaves(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const [leaves, users] = await Promise.all([store.getLeaves(), store.getAllUsers()]);
  res.json({ leaves, teamCount: users.length });
}

export async function createLeave(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { type, startDate, endDate, reason } = req.body ?? {};
  if (!VALID_LEAVE_TYPES.includes(type)) {
    res.status(400).json({ error: 'Invalid leave or work mode request type.' });
    return;
  }
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    res.status(400).json({ error: 'Valid YYYY-MM-DD startDate and endDate are required.' });
    return;
  }
  if (endDate < startDate) {
    res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    return;
  }
  if (!isNonEmptyString(reason, 500)) {
    res.status(400).json({ error: 'Please provide a brief reason (max 500 characters).' });
    return;
  }

  const leave: LeaveRequestRecord = {
    leaveId: `LV-${Date.now().toString().slice(-5)}`,
    userId: req.user.userId,
    userName: req.user.name,
    department: req.user.department,
    type,
    startDate,
    endDate,
    reason: reason.trim(),
    status: 'Pending',
  };

  await store.createLeave(leave);
  res.status(201).json({ leave });
}

export async function reviewLeave(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { leaveId } = req.params;
  const { status } = req.body ?? {};
  const validDecision: LeaveStatus | null =
    status === 'Approved' || status === 'Rejected' ? status : null;

  if (!isNonEmptyString(leaveId, 64) || !validDecision) {
    res.status(400).json({ error: 'Valid leaveId and decision (Approved/Rejected) are required.' });
    return;
  }

  const updated = await store.updateLeaveStatus(leaveId, validDecision, req.user.name);
  if (!updated) {
    res.status(404).json({ error: 'Leave request not found.' });
    return;
  }

  res.json({ leave: updated });
}

export async function getStandups(req: AuthenticatedRequest, res: Response): Promise<void> {
  const dateParam = req.query.date;
  const date = isIsoDate(dateParam) ? dateParam : getDateOffsetISO(0);
  const standups = await store.getStandupsByDate(date);
  res.json({ date, standups });
}

export async function createStandup(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { yesterday, today, blockers, date } = req.body ?? {};
  if (!isNonEmptyString(yesterday, 1000) || !isNonEmptyString(today, 1000)) {
    res.status(400).json({
      error: "Both Yesterday's Progress and Today's Plan are required.",
    });
    return;
  }

  const targetDate = isIsoDate(date) ? date : getDateOffsetISO(0);
  const blockerText =
    typeof blockers === 'string' && blockers.trim().length > 0
      ? blockers.trim().slice(0, 600)
      : 'None';

  const now = new Date();
  const submittedAt = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const entry: StandupLogRecord = {
    standupId: `ST-${Date.now().toString().slice(-5)}`,
    userId: req.user.userId,
    userName: req.user.name,
    userRoleTitle: req.user.jobTitle,
    department: req.user.department,
    date: targetDate,
    yesterday: yesterday.trim(),
    today: today.trim(),
    blockers: blockerText,
    submittedAt,
  };

  await store.createStandup(entry);
  res.status(201).json({ standup: entry });
}

export async function generateStandupDigest(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0 || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(400).json({
      error:
        'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets to generate the AI Standup Digest.',
    });
    return;
  }

  const dateParam = req.body?.date;
  const date = isIsoDate(dateParam) ? dateParam : getDateOffsetISO(0);
  const standups = await store.getStandupsByDate(date);

  if (standups.length === 0) {
    res.status(400).json({
      error: 'No standup logs found for this date to summarize.',
    });
    return;
  }

  const formattedEntries = standups
    .map(
      (s, i) =>
        `${i + 1}. ${s.userName} (${s.userRoleTitle}, ${s.department}):\n   - Yesterday: ${s.yesterday}\n   - Today: ${s.today}\n   - Blockers: ${s.blockers}`
    )
    .join('\n\n');

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Analyze these ${standups.length} daily team standup logs for ${date} and produce a crisp executive engineering & operations digest:\n\n${formattedEntries}`,
      config: {
        systemInstruction:
          'You are an executive Chief of Staff & Engineering Operations assistant for SmartDesk Hybrid. Synthesize the team standups into concise, actionable bullet points highlighting key wins, urgent blockers with owners, and recommended leadership actions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveOverview: {
              type: Type.STRING,
              description: 'A sharp 1-2 sentence executive summary of overall team momentum.',
            },
            keyWins: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 concise bullet points summarizing completed milestones and progress.',
            },
            urgentBlockers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific blockers mentioned by team members along with who is blocked.',
            },
            recommendedActions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 concrete next steps to unblock the team today.',
            },
          },
          required: ['executiveOverview', 'keyWins', 'urgentBlockers', 'recommendedActions'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    res.json({
      date,
      entryCount: standups.length,
      generatedAt: new Date().toISOString(),
      model: 'gemini-2.5-flash',
      digest: parsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate Gemini AI digest.';
    res.status(502).json({
      error: `Gemini API request failed: ${message}`,
    });
  }
}

export async function getAnalytics(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const today = getDateOffsetISO(0);
  const [desks, todayBookings, users, leaves] = await Promise.all([
    store.getAllDesks(),
    store.getBookingsByDate(today),
    store.getAllUsers(),
    store.getLeaves(),
  ]);

  const totalSeats = desks.filter((d) => d.status === 'active').length;
  const bookedToday = todayBookings.length;
  const checkedInToday = todayBookings.filter(
    (b) => b.status === 'Checked-In (On-Site)'
  ).length;
  const liveOccupancyPct =
    totalSeats > 0 ? Math.round((checkedInToday / totalSeats) * 100) : 0;
  const bookedPct =
    totalSeats > 0 ? Math.round((bookedToday / totalSeats) * 100) : 0;
  const notYetCheckedIn = Math.max(0, bookedToday - checkedInToday);
  const noShowRatePct =
    bookedToday > 0 ? Math.round((notYetCheckedIn / bookedToday) * 100) : 0;

  const pendingLeaves = leaves.filter((l) => l.status === 'Pending').length;

  // Hybrid work distribution derived from users + approved leaves active today
  let onSiteCount = 0;
  let remoteCount = 0;
  let onLeaveCount = 0;

  for (const user of users) {
    const activeLeave = leaves.find(
      (l) =>
        l.userId === user.userId &&
        l.status === 'Approved' &&
        l.startDate <= today &&
        l.endDate >= today
    );
    if (activeLeave) {
      if (activeLeave.type === 'Work From Home (WFH)') {
        remoteCount += 1;
      } else {
        onLeaveCount += 1;
      }
    } else if (user.workMode === 'remote') {
      remoteCount += 1;
    } else if (user.workMode === 'leave') {
      onLeaveCount += 1;
    } else {
      onSiteCount += 1;
    }
  }

  // Weekly utilization trend (Mon-Fri) with live today figure blended in
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDayName = dayNames[new Date().getDay()];
  const weekdayMap: Record<string, { booked: number; checkedIn: number }> = {
    Mon: { booked: 17, checkedIn: 15 },
    Tue: { booked: 21, checkedIn: 19 },
    Wed: { booked: 22, checkedIn: 20 },
    Thu: { booked: 19, checkedIn: 17 },
    Fri: { booked: 12, checkedIn: 10 },
  };
  if (weekdayMap[todayDayName]) {
    weekdayMap[todayDayName] = { booked: bookedToday, checkedIn: checkedInToday };
  }

  const weeklyOccupancy = (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map((day) => ({
    day,
    bookedCapacity: weekdayMap[day].booked,
    actualCheckIns: weekdayMap[day].checkedIn,
    capacityLimit: totalSeats,
  }));

  const hourlyUtilization = [
    { hour: '08:00', bookedCapacity: Math.max(4, Math.round(bookedToday * 0.45)), actualCheckIns: Math.max(3, Math.round(checkedInToday * 0.45)) },
    { hour: '09:00', bookedCapacity: Math.max(8, Math.round(bookedToday * 0.85)), actualCheckIns: Math.max(6, Math.round(checkedInToday * 0.8)) },
    { hour: '10:00', bookedCapacity: bookedToday, actualCheckIns: checkedInToday },
    { hour: '12:00', bookedCapacity: bookedToday, actualCheckIns: checkedInToday },
    { hour: '14:00', bookedCapacity: Math.max(bookedToday, bookedToday + 1), actualCheckIns: checkedInToday },
    { hour: '16:00', bookedCapacity: Math.max(6, Math.round(bookedToday * 0.78)), actualCheckIns: Math.max(5, Math.round(checkedInToday * 0.75)) },
    { hour: '18:00', bookedCapacity: Math.max(2, Math.round(bookedToday * 0.25)), actualCheckIns: Math.max(2, Math.round(checkedInToday * 0.25)) },
  ];

  const zoneBreakdown = (
    [
      'Engineering Pod',
      'Quiet Focus Zone',
      'Creative Lounge',
      'Executive Window Desks',
    ] as const
  ).map((zone) => {
    const total = desks.filter((d) => d.zone === zone).length;
    const occupied = todayBookings.filter((b) => b.zone === zone).length;
    const checkedIn = todayBookings.filter(
      (b) => b.zone === zone && b.status === 'Checked-In (On-Site)'
    ).length;
    return { zone, total, occupied, checkedIn };
  });

  res.json({
    kpis: {
      totalSeats,
      bookedToday,
      checkedInToday,
      liveOccupancyPct,
      bookedPct,
      noShowRatePct,
      pendingLeaves,
      totalStaff: users.length,
    },
    weeklyOccupancy,
    hourlyUtilization,
    hybridDistribution: [
      { name: 'On-Site', value: onSiteCount, color: '#10b981' },
      { name: 'Remote (WFH)', value: remoteCount, color: '#6366f1' },
      { name: 'On Leave', value: onLeaveCount, color: '#f59e0b' },
    ],
    zoneBreakdown,
  });
}
