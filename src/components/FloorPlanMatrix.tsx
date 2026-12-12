import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Monitor,
  QrCode,
  Trash2,
  User,
} from 'lucide-react';
import type {
  BookingItem,
  DeskItem,
  DeskZone,
  TimeSlot,
  UserProfile,
} from '../types/smartdesk';

interface FloorPlanMatrixProps {
  desks: DeskItem[];
  bookings: BookingItem[];
  selectedDate: string;
  onChangeDate: (date: string) => void;
  currentUser: UserProfile | null;
  onBookDesk: (deskId: string, timeSlot: TimeSlot) => Promise<void>;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onNavigateToQr: () => void;
  loading: boolean;
}

const ZONES: Array<'All Zones' | DeskZone> = [
  'All Zones',
  'Engineering Pod',
  'Quiet Focus Zone',
  'Creative Lounge',
  'Executive Window Desks',
];

const TIME_SLOTS: TimeSlot[] = [
  'Full Day (09:00 - 18:00)',
  'Morning (09:00 - 13:00)',
  'Afternoon (13:00 - 18:00)',
];

function getTodayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getTomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const FloorPlanMatrix: React.FC<FloorPlanMatrixProps> = ({
  desks,
  bookings,
  selectedDate,
  onChangeDate,
  currentUser,
  onBookDesk,
  onCancelBooking,
  onNavigateToQr,
  loading,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'All Zones' | DeskZone>('All Zones');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot>('Full Day (09:00 - 18:00)');
  const [activeDesk, setActiveDesk] = useState<DeskItem | null>(null);
  const [hoveredDeskId, setHoveredDeskId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const tomorrowISO = getTomorrowISO();

  const bookingByDeskId = useMemo(() => {
    const map = new Map<string, BookingItem>();
    for (const b of bookings) {
      if (b.status !== 'Cancelled') {
        map.set(b.deskId, b);
      }
    }
    return map;
  }, [bookings]);

  const myBookingForDate = useMemo(
    () =>
      bookings.find(
        (b) => b.userId === currentUser?.userId && b.status !== 'Cancelled'
      ) ?? null,
    [bookings, currentUser]
  );

  const visibleZones = useMemo(() => {
    const list: DeskZone[] = [
      'Engineering Pod',
      'Quiet Focus Zone',
      'Creative Lounge',
      'Executive Window Desks',
    ];
    return zoneFilter === 'All Zones' ? list : list.filter((z) => z === zoneFilter);
  }, [zoneFilter]);

  const counts = useMemo(() => {
    const total = desks.length;
    const occupied = bookingByDeskId.size;
    const mine = myBookingForDate ? 1 : 0;
    const available = Math.max(0, total - occupied);
    return { total, available, mine, othersOccupied: Math.max(0, occupied - mine) };
  }, [desks.length, bookingByDeskId.size, myBookingForDate]);

  async function handleConfirmBook(desk: DeskItem) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await onBookDesk(desk.deskId, selectedSlot);
      setSuccessMsg(
        `Desk ${desk.code} reserved for ${selectedDate} (${selectedSlot}).`
      );
      setActiveDesk(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRelease(booking: BookingItem) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await onCancelBooking(booking.bookingId);
      setSuccessMsg(`Released reservation for desk ${booking.deskCode}.`);
      setActiveDesk(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to release desk.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: Date, Time Slot, and Zone Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeDate(todayISO)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedDate === todayISO
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => onChangeDate(tomorrowISO)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedDate === tomorrowISO
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Tomorrow
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Calendar className="w-4 h-4 shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Clock className="w-4 h-4 shrink-0" />
              <select
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value as TimeSlot)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Color + Text State Legend (accessible, non-hue-only) */}
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500 inline-block" />
              <span className="tabular-nums">Available ({counts.available})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-indigo-500/25 border border-indigo-500 inline-block" />
              <span className="tabular-nums">Reserved by You ({counts.mine})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-rose-500/20 border border-rose-500 inline-block" />
              <span className="tabular-nums">Occupied ({counts.othersOccupied})</span>
            </div>
          </div>
        </div>

        {/* Zone Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {ZONES.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setZoneFilter(zone)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                zoneFilter === zone
                  ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {zone}
            </button>
          ))}
        </div>
      </div>

      {/* Current User Active Booking Banner */}
      {myBookingForDate && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/30">
          <div className="text-sm text-slate-800 dark:text-slate-200">
            <span className="font-semibold">Your Active Seat for {selectedDate}:</span>{' '}
            <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
              {myBookingForDate.deskCode}
            </span>{' '}
            <span className="text-slate-500 dark:text-slate-400">
              · {myBookingForDate.zone} · {myBookingForDate.timeSlot} · {myBookingForDate.status}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigateToQr}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>View QR Pass</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleRelease(myBookingForDate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Release Desk</span>
            </button>
          </div>
        </div>
      )}

      {/* Validation & Feedback Banners */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Architectural 2D Floor Plan + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Floor 04 — North & Skyline Wing Blueprint
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any Emerald desk to reserve · Hover Occupied desks for occupant details
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {counts.total} Workstations
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {visibleZones.map((zone) => {
                const zoneDesks = desks.filter((d) => d.zone === zone);
                const zoneOccupied = zoneDesks.filter((d) =>
                  bookingByDeskId.has(d.deskId)
                ).length;
                const gridColsClass =
                  zone === 'Engineering Pod' || zone === 'Executive Window Desks'
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3';

                return (
                  <section
                    key={zone}
                    className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 ${
                      zone === 'Executive Window Desks' && zoneFilter === 'All Zones'
                        ? 'md:col-span-2'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {zone}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {zoneDesks.length - zoneOccupied}/{zoneDesks.length} free
                      </span>
                    </div>

                    {zone === 'Executive Window Desks' && (
                      <div className="mb-2.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 border-b border-dashed border-slate-300 dark:border-slate-700 pb-1 text-center">
                        North Curtain Wall · Panoramic Skyline Glazing
                      </div>
                    )}

                    <div className={`grid ${gridColsClass} gap-2.5`}>
                      {zoneDesks.map((desk) => {
                        const booking = bookingByDeskId.get(desk.deskId);
                        const isMine =
                          booking && booking.userId === currentUser?.userId;
                        const isOccupied = Boolean(booking && !isMine);
                        const isSelected = activeDesk?.deskId === desk.deskId;

                        let tileStyle =
                          'border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-900 dark:text-emerald-100';
                        let stateLabel = 'Available';

                        if (isMine) {
                          tileStyle =
                            'border-indigo-500 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-900 dark:text-indigo-100';
                          stateLabel = 'Yours';
                        } else if (isOccupied) {
                          tileStyle =
                            'border-rose-400/50 dark:border-rose-500/40 bg-slate-200/70 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300';
                          stateLabel = 'Occupied';
                        }

                        return (
                          <div
                            key={desk.deskId}
                            className="relative"
                            onMouseEnter={() => setHoveredDeskId(desk.deskId)}
                            onMouseLeave={() => setHoveredDeskId(null)}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setErrorMsg(null);
                                setSuccessMsg(null);
                                setActiveDesk(desk);
                              }}
                              className={`w-full text-left rounded-lg border p-2.5 transition-all focus-visible:outline-2 focus-visible:outline-indigo-600 ${tileStyle} ${
                                isSelected
                                  ? 'ring-2 ring-indigo-600 dark:ring-indigo-400'
                                  : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-xs font-semibold tabular-nums">
                                  {desk.code}
                                </span>
                                {desk.hasDualMonitor && (
                                  <Monitor className="w-3 h-3 opacity-70 shrink-0" />
                                )}
                              </div>
                              <div className="mt-1.5 text-[11px] font-medium truncate">
                                {stateLabel}
                              </div>
                              <div className="text-[10px] opacity-75 truncate">
                                {booking
                                  ? booking.userName.split(' ')[0]
                                  : desk.isStandingDesk
                                    ? 'Standing'
                                    : 'Standard'}
                              </div>
                            </button>

                            {/* Hover Tooltip for Occupied / Reserved Desks */}
                            {hoveredDeskId === desk.deskId && booking && (
                              <div
                                role="tooltip"
                                className="pointer-events-none absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-lg text-xs"
                              >
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {booking.userName}
                                </div>
                                <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                                  {booking.userRoleTitle}
                                </div>
                                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                  <div>Status: {booking.status}</div>
                                  <div>Slot: {booking.timeSlot}</div>
                                  {booking.checkedInAt && (
                                    <div className="font-mono tabular-nums">
                                      Checked-in: {booking.checkedInAt}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* Desk Details & Action Panel */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Workstation Inspector
          </h3>

          {!activeDesk ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
                <Monitor className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Select any desk on the floor plan
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Click an available Emerald seat to book for {selectedDate}, or inspect an occupied desk.
              </p>
            </div>
          ) : (
            (() => {
              const booking = bookingByDeskId.get(activeDesk.deskId);
              const isMine = booking && booking.userId === currentUser?.userId;
              const canAdminRelease =
                booking && currentUser?.role === 'admin' && !isMine;

              return (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
                        {activeDesk.code}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeDesk.zone} · Row {activeDesk.row}, Seat {activeDesk.col}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        !booking
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isMine
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {!booking
                        ? 'Available'
                        : isMine
                          ? 'Reserved by You'
                          : 'Occupied'}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                      Hardware & Ergonomics
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      {activeDesk.amenities.map((a) => (
                        <div key={a}>· {a}</div>
                      ))}
                    </div>
                  </div>

                  {booking ? (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span>{booking.userName}</span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {booking.userRoleTitle} · {booking.timeSlot}
                      </div>
                      <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        Status: {booking.status}
                        {booking.checkedInAt ? ` (${booking.checkedInAt})` : ''}
                      </div>

                      {(isMine || canAdminRelease) && (
                        <div className="pt-2 flex flex-wrap gap-2">
                          {isMine && (
                            <button
                              type="button"
                              onClick={onNavigateToQr}
                              className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors whitespace-nowrap"
                            >
                              Open QR Pass
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleRelease(booking)}
                            className="flex-1 px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition-colors whitespace-nowrap"
                          >
                            {submitting ? 'Releasing...' : 'Cancel Booking'}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        Date: <span className="font-mono text-slate-900 dark:text-slate-100">{selectedDate}</span>
                        <br />
                        Slot: <span className="text-slate-900 dark:text-slate-100">{selectedSlot}</span>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleConfirmBook(activeDesk)}
                        className="w-full py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        {submitting
                          ? 'Reserving Desk...'
                          : `Reserve ${activeDesk.code}`}
                      </button>
                      {myBookingForDate && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          Note: You already hold desk {myBookingForDate.deskCode} on {selectedDate}. Release it first to switch seats.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
};
