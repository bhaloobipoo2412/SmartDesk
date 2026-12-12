import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  LeaveRequestItem,
  LeaveType,
  UserProfile,
  UserRole,
} from '../types/smartdesk';

interface LeaveTrackerViewProps {
  leaves: LeaveRequestItem[];
  currentUser: UserProfile | null;
  onCreateLeave: (payload: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }) => Promise<void>;
  onReviewLeave: (
    leaveId: string,
    status: 'Approved' | 'Rejected'
  ) => Promise<void>;
  onSwitchRole: (role: UserRole) => void;
}

const LEAVE_TYPES: LeaveType[] = [
  'Work From Home (WFH)',
  'Annual Leave',
  'Sick Leave',
];

function getTodayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export const LeaveTrackerView: React.FC<LeaveTrackerViewProps> = ({
  leaves,
  currentUser,
  onCreateLeave,
  onReviewLeave,
  onSwitchRole,
}) => {
  const todayISO = getTodayISO();
  const initialDate = new Date();
  const [calYear, setCalYear] = useState(initialDate.getFullYear());
  const [calMonth, setCalMonth] = useState(initialDate.getMonth());
  const [calMode, setCalMode] = useState<'month' | 'week'>('month');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Pending' | 'Approved' | 'Rejected'
  >('All');

  const [reqType, setReqType] = useState<LeaveType>('Work From Home (WFH)');
  const [startDate, setStartDate] = useState(todayISO);
  const [endDate, setEndDate] = useState(todayISO);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const calendarDays = useMemo(() => {
    if (calMode === 'week') {
      const ref = new Date();
      const dayOfWeek = ref.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const start = new Date(ref);
      start.setDate(ref.getDate() + mondayOffset);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(d.getDate()).padStart(2, '0')}`;
        return { dateISO: iso, dayNum: d.getDate(), inCurrentMonth: true };
      });
    }

    const firstDay = new Date(calYear, calMonth, 1);
    const lastDay = new Date(calYear, calMonth + 1, 0);
    const startPad = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const cells: Array<{
      dateISO: string;
      dayNum: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = startPad - 1; i >= 0; i--) {
      const d = new Date(calYear, calMonth, -i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ dateISO: iso, dayNum: d.getDate(), inCurrentMonth: false });
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      cells.push({ dateISO: iso, dayNum: day, inCurrentMonth: true });
    }

    while (cells.length % 7 !== 0) {
      const nextOffset = cells.length - startPad - lastDay.getDate() + 1;
      const d = new Date(calYear, calMonth + 1, nextOffset);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ dateISO: iso, dayNum: d.getDate(), inCurrentMonth: false });
    }

    return cells;
  }, [calMode, calYear, calMonth]);

  const filteredLeaves = useMemo(() => {
    if (statusFilter === 'All') return leaves;
    return leaves.filter((l) => l.status === statusFilter);
  }, [leaves, statusFilter]);

  const pendingLeaves = useMemo(
    () => leaves.filter((l) => l.status === 'Pending'),
    [leaves]
  );

  function prevMonth() {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  }

  async function handleSubmitRequest(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await onCreateLeave({ type: reqType, startDate, endDate, reason });
      setReason('');
      setFeedback({
        type: 'success',
        text: `Submitted ${reqType} request for ${startDate} to ${endDate}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to submit leave request.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDecision(
    leaveId: string,
    decision: 'Approved' | 'Rejected'
  ) {
    setFeedback(null);
    setReviewingId(leaveId);
    try {
      await onReviewLeave(leaveId, decision);
      setFeedback({
        type: 'success',
        text: `Request ${leaveId} marked as ${decision}. Occupancy forecast updated.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to review leave request.',
      });
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Team Hybrid Calendar */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {calMode === 'month'
                  ? formatMonthYear(calYear, calMonth)
                  : 'Current Week Team Schedule'}
              </h2>
              {calMode === 'month' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={prevMonth}
                    aria-label="Previous month"
                    className="p-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    aria-label="Next month"
                    className="p-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
              <button
                type="button"
                onClick={() => setCalMode('month')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  calMode === 'month'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCalMode('week')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  calMode === 'week'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell) => {
              const dayLeaves = leaves.filter(
                (l) =>
                  l.status !== 'Rejected' &&
                  l.startDate <= cell.dateISO &&
                  l.endDate >= cell.dateISO
              );
              const isToday = cell.dateISO === todayISO;

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => {
                    setStartDate(cell.dateISO);
                    setEndDate(cell.dateISO);
                  }}
                  className={`min-h-[84px] text-left p-2 rounded-lg border transition-colors flex flex-col justify-between ${
                    isToday
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                      : cell.inCurrentMonth
                        ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        : 'border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/10 opacity-50'
                  }`}
                >
                  <span
                    className={`text-xs font-mono tabular-nums font-medium ${
                      isToday
                        ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  <div className="space-y-1 mt-1 w-full overflow-hidden">
                    {dayLeaves.slice(0, 2).map((lv) => {
                      const isWfh = lv.type === 'Work From Home (WFH)';
                      const isPending = lv.status === 'Pending';
                      return (
                        <div
                          key={lv.leaveId}
                          title={`${lv.userName} · ${lv.type} (${lv.status})`}
                          className={`truncate text-[10px] px-1.5 py-0.5 rounded font-medium ${
                            isPending
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : isWfh
                                ? 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                                : 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {lv.userName.split(' ')[0]} ·{' '}
                          {isWfh ? 'WFH' : lv.type === 'Sick Leave' ? 'Sick' : 'Leave'}
                        </div>
                      );
                    })}
                    {dayLeaves.length > 2 && (
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 px-1">
                        +{dayLeaves.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Request Submission Form */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Submit Schedule / Leave Request
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any calendar day to autofill dates
            </p>
          </div>

          <form onSubmit={handleSubmitRequest} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Request Type
              </label>
              <select
                value={reqType}
                onChange={(e) => setReqType(e.target.value as LeaveType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {LEAVE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Reason / Handoff Notes
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                placeholder="Briefly describe coverage or remote focus plan..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      </div>

      {/* Approval Queue & All Requests Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {currentUser?.role === 'admin'
                ? `Manager Approval Queue (${pendingLeaves.length} Pending)`
                : 'Team Leave & WFH Directory'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentUser?.role === 'admin'
                ? 'Approving requests automatically updates team calendar and hybrid occupancy forecast'
                : 'Switch to Admin/Manager role in the sidebar to approve or reject pending requests'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser?.role !== 'admin' && (
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Switch to Manager View</span>
              </button>
            )}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-5 font-medium">Employee</th>
                <th className="py-2.5 px-5 font-medium">Type</th>
                <th className="py-2.5 px-5 font-medium">Dates</th>
                <th className="py-2.5 px-5 font-medium">Reason</th>
                <th className="py-2.5 px-5 font-medium">Status</th>
                <th className="py-2.5 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLeaves.map((leave) => (
                <tr
                  key={leave.leaveId}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 px-5">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {leave.userName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {leave.department}
                    </div>
                  </td>
                  <td className="py-3 px-5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {leave.type}
                  </td>
                  <td className="py-3 px-5 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {leave.startDate === leave.endDate
                      ? leave.startDate
                      : `${leave.startDate} → ${leave.endDate}`}
                  </td>
                  <td className="py-3 px-5 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                    {leave.reason}
                  </td>
                  <td
                    className={`py-3 px-5 font-medium whitespace-nowrap ${
                      leave.status === 'Approved'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : leave.status === 'Rejected'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {leave.status}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    {currentUser?.role === 'admin' && leave.status === 'Pending' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={reviewingId === leave.leaveId}
                          onClick={() => handleDecision(leave.leaveId, 'Approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={reviewingId === leave.leaveId}
                          onClick={() => handleDecision(leave.leaveId, 'Rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
                        >
                          <X className="w-3 h-3" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {leave.reviewedBy ? `By ${leave.reviewedBy}` : 'Awaiting Review'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredLeaves.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No leave or WFH requests match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
