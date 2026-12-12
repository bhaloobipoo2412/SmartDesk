import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, MapPin, Moon, QrCode, Sun } from 'lucide-react';
import { smartDeskApi } from './api/client.js';
import { Sidebar } from './components/Sidebar.jsx';
import { CommandDashboard } from './components/CommandDashboard.jsx';
import { FloorPlanMatrix } from './components/FloorPlanMatrix.jsx';
import { QrAttendanceView } from './components/QrAttendanceView.jsx';
import { LeaveTrackerView } from './components/LeaveTrackerView.jsx';
import { StandupFeedView } from './components/StandupFeedView.jsx';

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

const SECTION_LABELS = {
  dashboard: 'Command Dashboard',
  'floor-plan': 'Interactive Floor Plan',
  'qr-entry': 'QR Entry & Attendance',
  'leave-tracker': 'Leave & WFH Tracker',
  'standup-feed': 'Daily Standup Feed',
};

export default function App() {
  const todayISO = useMemo(() => getTodayISO(), []);

  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('smartdesk-theme') === 'dark';
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');

  const [currentUser, setCurrentUser] = useState(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [bootError, setBootError] = useState(null);

  const [floorDate, setFloorDate] = useState(todayISO);
  const [desks, setDesks] = useState([]);
  const [floorBookings, setFloorBookings] = useState([]);
  const [todayBookings, setTodayBookings] = useState([]);
  const [floorLoading, setFloorLoading] = useState(true);

  const [gateLogs, setGateLogs] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [standups, setStandups] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('smartdesk-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('smartdesk-theme', 'light');
    }
  }, [isDark]);

  const refreshWorkspaceData = useCallback(
    async (targetFloorDate) => {
      const [
        floorRes,
        todayFloorRes,
        logsRes,
        leavesRes,
        standupsRes,
        analyticsRes,
      ] = await Promise.all([
        smartDeskApi.getFloorPlan(targetFloorDate),
        targetFloorDate === todayISO
          ? Promise.resolve(null)
          : smartDeskApi.getFloorPlan(todayISO),
        smartDeskApi.getGateLogs(),
        smartDeskApi.getLeaves(),
        smartDeskApi.getStandups(todayISO),
        smartDeskApi.getAnalytics(),
      ]);

      setDesks(floorRes.desks);
      setFloorBookings(floorRes.bookings);
      setTodayBookings(
        todayFloorRes ? todayFloorRes.bookings : floorRes.bookings
      );
      setGateLogs(logsRes.gateLogs);
      setLeaves(leavesRes.leaves);
      setStandups(standupsRes.standups);
      setAnalytics(analyticsRes);
    },
    [todayISO]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        setFloorLoading(true);
        setAnalyticsLoading(true);
        const { user } = await smartDeskApi.switchSession('employee');
        if (!active) return;
        setCurrentUser(user);
        await refreshWorkspaceData(todayISO);
      } catch (err) {
        if (!active) return;
        setBootError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to SmartDesk Hybrid backend.'
        );
      } finally {
        if (active) {
          setFloorLoading(false);
          setAnalyticsLoading(false);
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [refreshWorkspaceData, todayISO]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    async function loadFloor() {
      setFloorLoading(true);
      try {
        const res = await smartDeskApi.getFloorPlan(floorDate);
        if (!active) return;
        setDesks(res.desks);
        setFloorBookings(res.bookings);
        if (floorDate === todayISO) {
          setTodayBookings(res.bookings);
        }
      } finally {
        if (active) setFloorLoading(false);
      }
    }
    loadFloor();
    return () => {
      active = false;
    };
  }, [floorDate, currentUser, todayISO]);

  async function handleSwitchRole(role) {
    if (switchingRole || currentUser?.role === role) return;
    setSwitchingRole(true);
    try {
      const { user } = await smartDeskApi.switchSession(role);
      setCurrentUser(user);
      await refreshWorkspaceData(floorDate);
    } finally {
      setSwitchingRole(false);
    }
  }

  async function handleBookDesk(deskId, timeSlot) {
    await smartDeskApi.createBooking(deskId, floorDate, timeSlot);
    await refreshWorkspaceData(floorDate);
  }

  async function handleCancelBooking(bookingId) {
    await smartDeskApi.cancelBooking(bookingId);
    await refreshWorkspaceData(floorDate);
  }

  async function handleRefreshQr(bookingId) {
    await smartDeskApi.refreshQrToken(bookingId);
    await refreshWorkspaceData(floorDate);
  }

  async function handleSimulateGateScan(qrToken, gate) {
    const result = await smartDeskApi.verifyQrCheckIn(qrToken, gate);
    await refreshWorkspaceData(floorDate);
    return {
      alreadyCheckedIn: result.alreadyCheckedIn,
      booking: result.booking,
    };
  }

  async function handleCreateLeave(payload) {
    await smartDeskApi.createLeave(payload);
    await refreshWorkspaceData(floorDate);
  }

  async function handleReviewLeave(leaveId, status) {
    await smartDeskApi.reviewLeave(leaveId, status);
    await refreshWorkspaceData(floorDate);
  }

  async function handleCreateStandup(payload) {
    await smartDeskApi.createStandup({ ...payload, date: todayISO });
    await refreshWorkspaceData(floorDate);
  }

  async function handleGenerateDigest() {
    return smartDeskApi.generateStandupDigest(todayISO);
  }

  const myTodayBooking = useMemo(
    () =>
      todayBookings.find(
        (b) => b.userId === currentUser?.userId && b.status !== 'Cancelled'
      ) ?? null,
    [todayBookings, currentUser]
  );

  const pendingLeavesCount = useMemo(
    () => leaves.filter((l) => l.status === 'Pending').length,
    [leaves]
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        currentUser={currentUser}
        onSwitchRole={handleSwitchRole}
        switchingRole={switchingRole}
        pendingLeavesCount={pendingLeavesCount}
      />

      <div
        className={`transition-[padding-left] duration-200 min-h-screen flex flex-col ${
          sidebarCollapsed ? 'pl-[72px]' : 'pl-[256px]'
        }`}
      >
        <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
              Workspace
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
            <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
              {SECTION_LABELS[activeSection]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5" />
              <span>{todayISO}</span>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {activeSection !== 'floor-plan' ? (
              <button
                type="button"
                onClick={() => setActiveSection('floor-plan')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Book Desk</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('qr-entry')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Check-In</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          {bootError ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-800 dark:text-rose-200">
              {bootError}
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <CommandDashboard
                  analytics={analytics}
                  loading={analyticsLoading}
                  isDark={isDark}
                  onNavigate={setActiveSection}
                />
              )}

              {activeSection === 'floor-plan' && (
                <FloorPlanMatrix
                  desks={desks}
                  bookings={floorBookings}
                  selectedDate={floorDate}
                  onChangeDate={setFloorDate}
                  currentUser={currentUser}
                  onBookDesk={handleBookDesk}
                  onCancelBooking={handleCancelBooking}
                  onNavigateToQr={() => setActiveSection('qr-entry')}
                  loading={floorLoading}
                />
              )}

              {activeSection === 'qr-entry' && (
                <QrAttendanceView
                  currentUser={currentUser}
                  myActiveBooking={myTodayBooking}
                  gateLogs={gateLogs}
                  onRefreshQr={handleRefreshQr}
                  onSimulateGateScan={handleSimulateGateScan}
                  onNavigateToFloorPlan={() => setActiveSection('floor-plan')}
                />
              )}

              {activeSection === 'leave-tracker' && (
                <LeaveTrackerView
                  leaves={leaves}
                  currentUser={currentUser}
                  onCreateLeave={handleCreateLeave}
                  onReviewLeave={handleReviewLeave}
                  onSwitchRole={handleSwitchRole}
                />
              )}

              {activeSection === 'standup-feed' && (
                <StandupFeedView
                  standups={standups}
                  date={todayISO}
                  currentUser={currentUser}
                  onCreateStandup={handleCreateStandup}
                  onGenerateDigest={handleGenerateDigest}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
