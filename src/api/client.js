let inMemoryToken = null;

export function setAuthToken(token) {
  inMemoryToken = token;
}

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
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
  return data;
}

export const smartDeskApi = {
  switchSession: async (role) => {
    const result = await apiRequest('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(result.token);
    return result;
  },

  getFloorPlan: (date) =>
    apiRequest(`/floor-plan?date=${encodeURIComponent(date)}`),

  createBooking: (deskId, date, timeSlot) =>
    apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify({ deskId, date, timeSlot }),
    }),

  cancelBooking: (bookingId) =>
    apiRequest(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    }),

  refreshQrToken: (bookingId) =>
    apiRequest(`/qr/refresh/${encodeURIComponent(bookingId)}`, {
      method: 'POST',
    }),

  verifyQrCheckIn: (qrToken, gate) =>
    apiRequest('/qr/verify', {
      method: 'POST',
      body: JSON.stringify({ qrToken, gate }),
    }),

  getGateLogs: () => apiRequest('/qr/logs'),

  getLeaves: () => apiRequest('/leaves'),

  createLeave: (payload) =>
    apiRequest('/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewLeave: (leaveId, status) =>
    apiRequest(`/leaves/${encodeURIComponent(leaveId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getStandups: (date) =>
    apiRequest(`/standups?date=${encodeURIComponent(date)}`),

  createStandup: (payload) =>
    apiRequest('/standups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateStandupDigest: (date) =>
    apiRequest('/standups/ai-digest', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  getAnalytics: () => apiRequest('/analytics'),
};
