import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  AiStandupDigest,
  StandupLogItem,
  UserProfile,
} from '../types/smartdesk';

interface StandupFeedViewProps {
  standups: StandupLogItem[];
  date: string;
  currentUser: UserProfile | null;
  onCreateStandup: (payload: {
    yesterday: string;
    today: string;
    blockers: string;
  }) => Promise<void>;
  onGenerateDigest: () => Promise<AiStandupDigest>;
}

export const StandupFeedView: React.FC<StandupFeedViewProps> = ({
  standups,
  date,
  currentUser,
  onCreateStandup,
  onGenerateDigest,
}) => {
  const [yesterday, setYesterday] = useState('');
  const [todayPlan, setTodayPlan] = useState('');
  const [blockers, setBlockers] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBlockers, setOnlyBlockers] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState<string | null>(null);
  const [digestResult, setDigestResult] = useState<AiStandupDigest | null>(null);

  const filteredStandups = useMemo(() => {
    return standups.filter((s) => {
      if (onlyBlockers && s.blockers.toLowerCase() === 'none') {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        s.userName.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.yesterday.toLowerCase().includes(q) ||
        s.today.toLowerCase().includes(q) ||
        s.blockers.toLowerCase().includes(q)
      );
    });
  }, [standups, searchQuery, onlyBlockers]);

  async function handleSubmitStandup(e: React.FormEvent) {
    e.preventDefault();
    setSubmitNotice(null);
    setSubmitting(true);
    try {
      await onCreateStandup({
        yesterday,
        today: todayPlan,
        blockers: blockers.trim() || 'None',
      });
      setYesterday('');
      setTodayPlan('');
      setBlockers('');
      setSubmitNotice({
        type: 'success',
        text: 'Daily standup published to the team feed.',
      });
    } catch (err) {
      setSubmitNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to post standup update.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRunAiDigest() {
    setDigestError(null);
    setDigestLoading(true);
    try {
      const result = await onGenerateDigest();
      setDigestResult(result);
    } catch (err) {
      setDigestError(
        err instanceof Error ? err.message : 'Unable to generate AI digest.'
      );
    } finally {
      setDigestLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Standup Form + AI Digest Engine */}
        <div className="xl:col-span-5 space-y-6">
          {/* Structured 3-Field Standup Check-In Form */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Post Daily Standup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Posting as {currentUser?.name} · {date}
              </p>
            </div>

            <form onSubmit={handleSubmitStandup} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Yesterday&apos;s Progress
                </label>
                <textarea
                  rows={2}
                  required
                  value={yesterday}
                  onChange={(e) => setYesterday(e.target.value)}
                  placeholder="Completed milestones, PRs merged, or reviews..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Today&apos;s Plan
                </label>
                <textarea
                  rows={2}
                  required
                  value={todayPlan}
                  onChange={(e) => setTodayPlan(e.target.value)}
                  placeholder="Primary focus areas and deliverables for today..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Blockers (leave blank if none)
                </label>
                <textarea
                  rows={2}
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Dependencies, environment issues, or review bottlenecks..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              {submitNotice && (
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${
                    submitNotice.type === 'success'
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                      : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {submitNotice.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{submitNotice.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Publishing...' : 'Submit Standup Update'}</span>
              </button>
            </form>
          </div>

          {/* AI Executive Summary Feature */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Executive Standup Digest
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Synthesize {standups.length} standup logs into key wins and urgent blockers
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={digestLoading || standups.length === 0}
              onClick={handleRunAiDigest}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {digestLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {digestLoading
                  ? 'Synthesizing Team Updates...'
                  : 'Generate AI Team Standup Digest'}
              </span>
            </button>

            {digestError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 px-3.5 py-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{digestError}</span>
              </div>
            )}

            {digestResult && (
              <div className="pt-2 space-y-4 text-xs border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    Executive Overview
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {digestResult.digest.executiveOverview}
                  </p>
                </div>

                <div>
                  <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                    Key Wins
                  </div>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {digestResult.digest.keyWins.map((win, idx) => (
                      <li key={idx}>{win}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="font-semibold text-rose-700 dark:text-rose-400 mb-1.5">
                    Urgent Blockers
                  </div>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {digestResult.digest.urgentBlockers.map((blk, idx) => (
                      <li key={idx}>{blk}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="font-semibold text-indigo-700 dark:text-indigo-400 mb-1.5">
                    Recommended Leadership Actions
                  </div>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {digestResult.digest.recommendedActions.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 pt-1">
                  Synthesized {digestResult.entryCount} entries ·{' '}
                  {new Date(digestResult.generatedAt).toLocaleTimeString()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Team Async Standup Feed */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Team Async Standup Log ({filteredStandups.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily check-ins for {date}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search teammate or topic..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyBlockers((b) => !b)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  onlyBlockers
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                Blockers Only
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredStandups.map((item) => {
              const hasBlocker =
                item.blockers && item.blockers.trim().toLowerCase() !== 'none';
              return (
                <article key={item.standupId} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.userName}{' '}
                      <span className="font-normal text-xs text-slate-500 dark:text-slate-400">
                        · {item.userRoleTitle} · {item.department}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                      {item.submittedAt}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 text-xs">
                    <div>
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        Yesterday:{' '}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {item.yesterday}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        Today:{' '}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {item.today}
                      </span>
                    </div>
                    <div>
                      <span
                        className={`font-medium ${
                          hasBlocker
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Blockers:{' '}
                      </span>
                      <span
                        className={
                          hasBlocker
                            ? 'text-rose-700 dark:text-rose-300 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {item.blockers}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}

            {filteredStandups.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                No standup updates match your current filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
