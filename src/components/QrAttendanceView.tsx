import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  RefreshCw,
  ScanLine,
  ShieldAlert,
} from 'lucide-react';
import type {
  BookingItem,
  GateScanLogItem,
  UserProfile,
} from '../types/smartdesk';

interface QrAttendanceViewProps {
  currentUser: UserProfile | null;
  myActiveBooking: BookingItem | null;
  gateLogs: GateScanLogItem[];
  onRefreshQr: (bookingId: string) => Promise<void>;
  onSimulateGateScan: (qrToken: string, gate: string) => Promise<{
    alreadyCheckedIn: boolean;
    booking: BookingItem;
  }>;
  onNavigateToFloorPlan: () => void;
}

const GATES = [
  'Turnstile A-01 (Main Lobby)',
  'Turnstile B-02 (North Wing)',
  'Studio Elevator Gate C',
];

export const QrAttendanceView: React.FC<QrAttendanceViewProps> = ({
  currentUser,
  myActiveBooking,
  gateLogs,
  onRefreshQr,
  onSimulateGateScan,
  onNavigateToFloorPlan,
}) => {
  const [selectedGate, setSelectedGate] = useState(GATES[0]);
  const [customTokenInput, setCustomTokenInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  async function handleRefreshToken() {
    if (!myActiveBooking) return;
    setRefreshing(true);
    setScanMessage(null);
    try {
      await onRefreshQr(myActiveBooking.bookingId);
      setScanMessage({
        type: 'success',
        text: 'Generated fresh HMAC-signed QR token.',
      });
    } catch (err) {
      setScanMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to refresh QR pass.',
      });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleGateScan(tokenOverride?: string) {
    const tokenToVerify = tokenOverride ?? myActiveBooking?.qrToken ?? '';
    if (!tokenToVerify) return;
    setScanning(true);
    setScanMessage(null);
    try {
      const result = await onSimulateGateScan(tokenToVerify, selectedGate);
      setScanMessage({
        type: 'success',
        text: result.alreadyCheckedIn
          ? `${result.booking.userName} already checked in (${result.booking.checkedInAt}). Re-entry verified at ${selectedGate}.`
          : `Gate scan verified! ${result.booking.userName} checked into ${result.booking.deskCode} at ${result.booking.checkedInAt}.`,
      });
    } catch (err) {
      setScanMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gate verification failed.',
      });
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Live Employee QR Pass */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Mobile Access QR Pass
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dynamic cryptographic token bound to your reservation
                </p>
              </div>
              {myActiveBooking && (
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    myActiveBooking.status === 'Checked-In (On-Site)'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {myActiveBooking.status}
                </span>
              )}
            </div>

            {!myActiveBooking ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  No active desk booking for today
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Reserve a workstation on the floor plan first to issue a time-sensitive QR entry pass.
                </p>
                <button
                  type="button"
                  onClick={onNavigateToFloorPlan}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors"
                >
                  Reserve a Desk
                </button>
              </div>
            ) : (
              <div className="py-6 flex flex-col items-center text-center space-y-5">
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
                  <QRCodeSVG
                    value={myActiveBooking.qrToken}
                    size={196}
                    level="M"
                    includeMargin={false}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                  />
                </div>

                <div className="w-full space-y-2 text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Pass Holder</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {currentUser?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Assigned Seat</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {myActiveBooking.deskCode} · {myActiveBooking.zone}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Booking ID</span>
                    <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {myActiveBooking.bookingId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Issued At</span>
                    <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {new Date(myActiveBooking.qrGeneratedAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {myActiveBooking && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefreshToken}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Rotating Signature...' : 'Refresh QR Token'}</span>
            </button>
          )}
        </div>

        {/* Right: Office Kiosk Scanner Simulator */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Office Kiosk Scanner Simulator
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Simulate physical lobby turnstile verification against Express QR endpoint
                </p>
              </div>
              <select
                value={selectedGate}
                onChange={(e) => setSelectedGate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {GATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {myActiveBooking && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Signed Token Payload (BookingID + UserID + Timestamp + HMAC)</span>
                </div>
                <div className="font-mono text-[11px] break-all text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
                  {myActiveBooking.qrToken}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => handleGateScan()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <ScanLine className="w-4 h-4" />
                    <span>{scanning ? 'Verifying Pass...' : 'Simulate Gate Scan'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => handleGateScan('SDH:TAMPERED:TOKEN:12345:badsignature')}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Test Tampered Token</span>
                  </button>
                </div>
              </div>
            )}

            {/* Manual Token Verification Input */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customTokenInput}
                onChange={(e) => setCustomTokenInput(e.target.value)}
                placeholder="Paste any QR token payload to verify manually..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={scanning || !customTokenInput.trim()}
                onClick={() => handleGateScan(customTokenInput.trim())}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap"
              >
                Verify Token
              </button>
            </div>

            {scanMessage && (
              <div
                className={`flex items-center gap-2.5 px-4 py-3 rounded-lg border text-xs ${
                  scanMessage.type === 'success'
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                }`}
              >
                {scanMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{scanMessage.text}</span>
              </div>
            )}
          </div>

          {/* Live Gate Entry Audit Table */}
          <div className="pt-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              Recent Turnstile Check-In Log
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 px-3 font-medium">Time</th>
                      <th className="py-2 px-3 font-medium">Employee</th>
                      <th className="py-2 px-3 font-medium">Desk</th>
                      <th className="py-2 px-3 font-medium">Gate</th>
                      <th className="py-2 px-3 font-medium text-right">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {gateLogs.map((log) => (
                      <tr
                        key={log.logId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {log.scannedAt}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                          {log.userName}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-300">
                          {log.deskCode}
                        </td>
                        <td className="py-2 px-3 text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                          {log.gate}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-medium ${
                            log.result === 'Verified'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {log.result}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
