import React from 'react';
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { NavSection, UserProfile, UserRole } from '../types/smartdesk';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  currentUser: UserProfile | null;
  onSwitchRole: (role: UserRole) => void;
  switchingRole: boolean;
  pendingLeavesCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Command Dashboard', icon: LayoutDashboard },
  { id: 'floor-plan', label: 'Interactive Floor Plan', icon: MapPin },
  { id: 'qr-entry', label: 'QR Entry & Attendance', icon: QrCode },
  { id: 'leave-tracker', label: 'Leave & WFH Tracker', icon: CalendarCheck },
  { id: 'standup-feed', label: 'Daily Standup Feed', icon: MessageSquareText },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  currentUser,
  onSwitchRole,
  switchingRole,
  pendingLeavesCount,
}) => {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-200 ${
        collapsed ? 'w-[72px]' : 'w-[256px]'
      }`}
    >
      {/* Brand Row */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0 text-white font-display font-bold text-sm tracking-tight">
            SD
          </div>
          {!collapsed && (
            <span className="font-display font-semibold text-[15px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              SmartDesk Hybrid
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto" aria-label="Primary Workspace Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-indigo-600 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed &&
                item.id === 'leave-tracker' &&
                pendingLeavesCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isActive
                        ? 'text-slate-200'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {pendingLeavesCount}
                  </span>
                )}
            </button>
          );
        })}
      </nav>

      {/* RBAC Role Switcher & User Identity */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
        {!collapsed && (
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1">
              Active Access Role
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => onSwitchRole('admin')}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.role === 'admin'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => onSwitchRole('employee')}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  currentUser?.role === 'employee'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Employee</span>
              </button>
            </div>
          </div>
        )}

        {currentUser && (
          <div className="flex items-center gap-2.5 px-1 py-1">
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center text-xs font-mono font-semibold shrink-0">
              {currentUser.avatarInitials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {currentUser.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentUser.jobTitle} · {currentUser.role === 'admin' ? 'Manager' : 'Staff'}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
