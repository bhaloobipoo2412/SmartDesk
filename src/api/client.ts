import type {
  AiStandupDigest,
  AnalyticsPayload,
  BookingItem,
  DeskItem,
  GateScanLogItem,
  LeaveRequestItem,
  LeaveStatus,
  LeaveType,
  StandupLogItem,
  TimeSlot,
  UserProfile,
  UserRole,
} from '../types/smartdesk';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const smartDeskApi = {
  switchSession: async (role: UserRole): Promise<{ token: string; user: UserProfile }> => {
    const result = await apiRequest<{ token: string; user: UserProfile }>('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(result.token);
    return result;
  },

  getFloorPlan: (date: string) =>
    apiRequest<{
      date: string;
      desks: DeskItem[];
      bookings: BookingItem[];
      currentUserId: string;
    }>(`/floor-plan?date=${encodeURIComponent(date)}`),

  createBooking: (deskId: string, date: string, timeSlot: TimeSlot) =>
    apiRequest<{ booking: BookingItem }>('/bookings', {
      method: 'POST',
      body: JSON.stringify({ deskId, date, timeSlot }),
    }),

  cancelBooking: (bookingId: string) =>
    apiRequest<{ booking: BookingItem }>(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    }),

  refreshQrToken: (bookingId: string) =>
    apiRequest<{ booking: BookingItem }>(`/qr/refresh/${encodeURIComponent(bookingId)}`, {
      method: 'POST',
    }),

  verifyQrCheckIn: (qrToken: string, gate: string) =>
    apiRequest<{
      booking: BookingItem;
      alreadyCheckedIn: boolean;
      gateLogs: GateScanLogItem[];
    }>('/qr/verify', {
      method: 'POST',
      body: JSON.stringify({ qrToken, gate }),
    }),

  getGateLogs: () =>
    apiRequest<{ gateLogs: GateScanLogItem[] }>('/qr/logs'),

  getLeaves: () =>
    apiRequest<{ leaves: LeaveRequestItem[]; teamCount: number }>('/leaves'),

  createLeave: (payload: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }) =>
    apiRequest<{ leave: LeaveRequestItem }>('/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewLeave: (leaveId: string, status: Extract<LeaveStatus, 'Approved' | 'Rejected'>) =>
    apiRequest<{ leave: LeaveRequestItem }>(`/leaves/${encodeURIComponent(leaveId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getStandups: (date: string) =>
    apiRequest<{ date: string; standups: StandupLogItem[] }>(
      `/standups?date=${encodeURIComponent(date)}`
    ),

  createStandup: (payload: {
    yesterday: string;
    today: string;
    blockers: string;
    date: string;
  }) =>
    apiRequest<{ standup: StandupLogItem }>('/standups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateStandupDigest: (date: string) =>
    apiRequest<AiStandupDigest>('/standups/ai-digest', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  getAnalytics: () => apiRequest<AnalyticsPayload>('/analytics'),
};
