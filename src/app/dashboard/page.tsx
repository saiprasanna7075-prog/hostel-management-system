'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  BedDouble,
  CalendarDays,
  MessageSquareWarning,
  Activity,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Wrench,
  CreditCard,
  Zap,
  UserPlus,
  ChevronRight,
  ArrowRight,
  DoorOpen,
  LayoutGrid,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

type Tone = 'rose' | 'indigo' | 'emerald' | 'amber' | 'slate';

const TONE_ICON_BOX: Record<Tone, string> = {
  rose: 'bg-[#F43F5E]/15 border-[#F43F5E]/25 text-[#F43F5E]',
  indigo: 'bg-indigo-500/15 border-indigo-500/25 text-indigo-500 dark:text-indigo-400',
  emerald: 'bg-emerald-500/15 border-emerald-500/25 text-emerald-500 dark:text-emerald-400',
  amber: 'bg-amber-500/15 border-amber-500/25 text-amber-500 dark:text-amber-400',
  slate: 'bg-cyan-500/15 border-cyan-500/25 text-cyan-500 dark:text-cyan-400',
};

const TONE_GLOW: Record<Tone, string> = {
  rose: 'bg-[#F43F5E]/10',
  indigo: 'bg-indigo-500/10',
  emerald: 'bg-emerald-500/10',
  amber: 'bg-amber-500/10',
  slate: 'bg-cyan-500/10',
};

const TONE_CARD_HOVER: Record<Tone, string> = {
  rose: 'hover:border-[#F43F5E]/40',
  indigo: 'hover:border-indigo-500/40',
  emerald: 'hover:border-emerald-500/40',
  amber: 'hover:border-amber-500/40',
  slate: 'hover:border-cyan-500/40',
};

const TONE_ACTION_TILE: Record<Tone, string> = {
  rose: 'hover:bg-[#F43F5E]/10 hover:border-[#F43F5E]/40',
  indigo: 'hover:bg-indigo-500/10 hover:border-indigo-500/40',
  emerald: 'hover:bg-emerald-500/10 hover:border-emerald-500/40',
  amber: 'hover:bg-amber-500/10 hover:border-amber-500/40',
  slate: 'hover:bg-cyan-500/10 hover:border-cyan-500/40',
};

const TONE_BADGE_CIRCLE: Record<Tone, string> = {
  rose: 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/25',
  indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
  emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  slate: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
};

const TONE_ALERT_ROW: Record<Tone, { row: string; icon: string }> = {
  rose: {
    row: 'bg-[#F43F5E]/10 hover:bg-[#F43F5E]/15 border-[#F43F5E]/25',
    icon: 'bg-[#F43F5E]/20 text-[#F43F5E]',
  },
  amber: {
    row: 'bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/25',
    icon: 'bg-amber-500/20 text-amber-500 dark:text-amber-400',
  },
  emerald: {
    row: 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/25',
    icon: 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-400',
  },
  indigo: {
    row: 'bg-indigo-500/10 hover:bg-indigo-500/15 border-indigo-500/25',
    icon: 'bg-indigo-500/20 text-indigo-500 dark:text-indigo-400',
  },
  slate: {
    row: 'bg-cyan-500/10 hover:bg-cyan-500/15 border-cyan-500/25',
    icon: 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-400',
  },
};

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatRelativeTime(dateInput: string | Date | undefined): string {
  if (!dateInput) return 'just now';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

function parseJsonSafe(raw: unknown): any {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

interface FeedItem {
  id: string;
  title: string;
  detail: string;
  tone: Tone;
  icon: LucideIcon;
  time: string;
}

function formatAuditEntry(log: any): FeedItem {
  const parsed = parseJsonSafe(log.newValue);
  const action = String(log.action || '').toUpperCase();
  const time = formatRelativeTime(log.createdAt);

  if (action.includes('RESIDENT')) {
    const name = parsed?.name || parsed?.studentId || log.entityId || 'Resident record';
    return {
      id: log.id,
      title: action.includes('CREATE') || action.includes('REGISTER') ? 'New resident added' : 'Resident updated',
      detail: typeof name === 'string' ? name : 'Hostel directory',
      tone: 'emerald',
      icon: UserPlus,
      time,
    };
  }
  if (action.includes('ALLOCAT') || action.includes('CHECK_IN') || action.includes('CHECK_OUT')) {
    const roomLabel = parsed?.bedNumber || parsed?.bedId || '';
    return {
      id: log.id,
      title: action.includes('CHECK_IN')
        ? 'Resident checked in'
        : action.includes('CHECK_OUT')
        ? 'Room vacated'
        : 'Bed allocated',
      detail: roomLabel ? `Bed ${roomLabel}` : log.username || 'Hostel Allocation',
      tone: 'slate',
      icon: BedDouble,
      time,
    };
  }
  if (action.includes('COMPLAINT')) {
    const title = parsed?.title || parsed?.category || 'Grievance ticket';
    return {
      id: log.id,
      title: action.includes('UPDATE') ? 'Complaint updated' : 'Complaint raised',
      detail: typeof title === 'string' ? title : 'Support queue',
      tone: 'rose',
      icon: AlertCircle,
      time,
    };
  }
  if (action.includes('MAINTENANCE')) {
    const loc = parsed?.location || parsed?.category || 'Facility ticket';
    return {
      id: log.id,
      title: action.includes('UPDATE') ? 'Maintenance updated' : 'Maintenance request',
      detail: typeof loc === 'string' ? loc : 'Facility ops',
      tone: 'indigo',
      icon: Wrench,
      time,
    };
  }
  if (action.includes('LEAVE')) {
    const passType = parsed?.passType === 'DAY_PASS' ? 'Day Pass' : 'Home Pass';
    return {
      id: log.id,
      title: action.includes('APPROVED')
        ? `${passType} approved`
        : action.includes('REJECTED')
        ? `${passType} rejected`
        : `${passType} requested`,
      detail: log.username || 'Leave Registry',
      tone: 'amber',
      icon: CalendarDays,
      time,
    };
  }
  if (action.includes('FEE') || action.includes('PAYMENT')) {
    return {
      id: log.id,
      title: action.includes('PAYMENT') ? 'Fee payment recorded' : 'Fee record created',
      detail: parsed?.feeType || log.username || 'Accounts',
      tone: 'emerald',
      icon: CreditCard,
      time,
    };
  }
  if (action.includes('WARDEN') || action.includes('BULK') || action.includes('SAVE_') || action.includes('CREATE_')) {
    return {
      id: log.id,
      title: action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
      detail: log.entityType || log.username || 'Infrastructure',
      tone: 'indigo',
      icon: Building2,
      time,
    };
  }

  return {
    id: log.id,
    title: action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) || 'System event',
    detail: log.username ? `by ${log.username}` : log.entityType || 'Hostel MS',
    tone: 'slate',
    icon: Activity,
    time,
  };
}

function HeroBanner({
  titlePrimary,
  titleAccent,
  subtitle,
  badgeText,
}: {
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  badgeText?: string | null;
}) {
  return (
    <section
      aria-label={`${titlePrimary} ${titleAccent}`}
      className="relative overflow-hidden rounded-2xl bg-[#111115] border border-[#27272A] min-h-[175px] sm:min-h-[195px] flex items-center"
    >
      <img
        src="/images/hero-hostel-banner.jpg"
        alt="Modern illuminated hostel building"
        className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#111115] via-[#111115]/90 sm:via-[#111115]/75 to-transparent"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-14 pointer-events-none opacity-75"
      >
        <path
          d="M0,90 C220,120 380,45 620,82 C850,115 1020,38 1200,72 L1200,120 L0,120 Z"
          fill="url(#crimsonHeroWave)"
        />
        <defs>
          <linearGradient id="crimsonHeroWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#E11D48" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.18" />
          </linearGradient>
        </defs>
      </svg>

      <div className="relative z-10 p-6 sm:p-8 max-w-xl">
        <div className="pl-4 border-l-[3px] border-[#F43F5E]">
          {badgeText && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[10px] font-semibold uppercase tracking-wider text-[#F43F5E] mb-2">
              <ShieldCheck className="w-3 h-3" />
              <span>{badgeText}</span>
            </span>
          )}
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F4F4F5] leading-tight">
            {titlePrimary}
            <span className="block text-[#F43F5E]">{titleAccent}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2.5 leading-relaxed max-w-md">{subtitle}</p>
        </div>
      </div>
    </section>
  );
}

function KpiCard({
  href,
  label,
  value,
  sublabel,
  sublabelEmerald,
  icon: Icon,
  tone,
}: {
  href: string;
  label: string;
  value: string | number;
  sublabel?: string;
  sublabelEmerald?: boolean;
  icon: LucideIcon;
  tone: Tone;
}) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] ${TONE_CARD_HOVER[tone]} p-5 flex items-center gap-4 transition-colors`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-6 -bottom-6 w-24 h-24 rounded-full ${TONE_GLOW[tone]} blur-xl`}
      />
      <div
        className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 ${TONE_ICON_BOX[tone]}`}
      >
        <Icon strokeWidth={1.75} className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA] truncate">{label}</p>
        <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
          <span className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none truncate">
            {value}
          </span>
          {sublabel && (
            <span
              className={`text-[11px] truncate ${
                sublabelEmerald
                  ? 'font-semibold text-emerald-500 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-[#A1A1AA]'
              }`}
            >
              {sublabel}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

interface QuickActionItem {
  label: string;
  href: string;
  icon: LucideIcon;
  tone: Tone;
}

function QuickActionsCard({ actions }: { actions: QuickActionItem[] }) {
  return (
    <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5 flex flex-col justify-between">
      <div className="flex items-center gap-2 mb-4">
        <Zap strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
        <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">Quick Actions</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
        {actions.map((act) => {
          const Icon = act.icon;
          const iconOnlyColor = TONE_ICON_BOX[act.tone].replace(/border-[^\s]+/g, '');
          return (
            <Link
              key={act.href + act.label}
              href={act.href}
              className={`group rounded-xl bg-slate-50 dark:bg-[#1C1C22]/75 border border-slate-200 dark:border-[#27272A] ${TONE_ACTION_TILE[act.tone]} p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-all`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform ${iconOnlyColor}`}
              >
                <Icon strokeWidth={1.75} className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-[#F4F4F5]">{act.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function DonutRingCard({
  title,
  icon: Icon,
  actionLabel,
  actionHref,
  percentage,
  centerSublabel,
  hasData,
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
  totalLabel,
  totalValue,
}: {
  title: string;
  icon: LucideIcon;
  actionLabel: string;
  actionHref: string;
  percentage: number;
  centerSublabel: string;
  hasData: boolean;
  primaryLabel: string;
  primaryValue: string | number;
  secondaryLabel: string;
  secondaryValue: string | number;
  totalLabel: string;
  totalValue: string | number;
}) {
  const safePct = Math.max(0, Math.min(100, percentage));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safePct / 100) * circumference;

  return (
    <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">{title}</h2>
        </div>
        <Link href={actionHref} className="text-xs text-[#F43F5E] hover:underline font-medium">
          {actionLabel} &rarr;
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="relative w-32 h-32 flex-shrink-0">
          <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-slate-200 dark:text-[#27272A]"
              strokeWidth="12"
            />
            {hasData && (
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-2xl font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
              {safePct}%
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-[#A1A1AA] mt-1">
              {centerSublabel}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5 text-xs">
          <div className="flex items-center justify-between px-1">
            <span className="flex items-center gap-2 text-slate-600 dark:text-[#A1A1AA]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E]" />
              <span>{primaryLabel}</span>
            </span>
            <span className="font-semibold text-slate-900 dark:text-[#F4F4F5] tabular-nums">{primaryValue}</span>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="flex items-center gap-2 text-slate-600 dark:text-[#A1A1AA]">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>{secondaryLabel}</span>
            </span>
            <span className="font-semibold text-slate-900 dark:text-[#F4F4F5] tabular-nums">{secondaryValue}</span>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1C1C22]/80 border border-slate-200 dark:border-[#27272A]">
            <span className="text-slate-600 dark:text-[#A1A1AA] font-medium">{totalLabel}</span>
            <span className="font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums text-sm">{totalValue}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityFeedCard({
  title,
  viewAllHref,
  items,
  emptyText,
}: {
  title: string;
  viewAllHref: string;
  items: FeedItem[];
  emptyText: string;
}) {
  return (
    <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">{title}</h2>
        </div>
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#F43F5E] hover:underline"
        >
          <span>View All</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">{emptyText}</div>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-[#27272A]/60 last:border-b-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 ${TONE_BADGE_CIRCLE[item.tone]}`}
                  >
                    <Icon strokeWidth={1.75} className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 text-xs">
                    <p className="text-slate-800 dark:text-[#F4F4F5] truncate">
                      <span className="font-semibold">{item.title}</span>
                      <span className="text-slate-400 dark:text-[#71717A] mx-1.5">&ndash;</span>
                      <span className="text-slate-600 dark:text-[#A1A1AA]">{item.detail}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 dark:text-[#71717A] whitespace-nowrap flex-shrink-0">
                  {item.time}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AlertRowItem {
  label: string;
  href: string;
  icon: LucideIcon;
  tone: Tone;
}

function AlertsPanelCard({
  title,
  viewAllHref,
  rows,
}: {
  title: string;
  viewAllHref: string;
  rows: AlertRowItem[];
}) {
  return (
    <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <AlertCircle strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">{title}</h2>
        </div>
        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#F43F5E] hover:underline"
        >
          <span>View All</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="space-y-3">
        {rows.map((row) => {
          const Icon = row.icon;
          const style = TONE_ALERT_ROW[row.tone];
          return (
            <Link
              key={row.href + row.label}
              href={row.href}
              className={`flex items-center justify-between px-4 py-3.5 rounded-xl border transition-colors group ${style.row}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${style.icon}`}>
                  <Icon strokeWidth={1.75} className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-[#F4F4F5] truncate">
                  {row.label}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [residentData, setResidentData] = useState<any>(null);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('Welcome');

  useEffect(() => {
    setGreeting(getTimeGreeting());

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then(async (userData) => {
        if (userData.success) {
          setCurrentUser(userData.user);

          if (userData.user.role === 'RESIDENT') {
            if (userData.user.resident?.id) {
              const resRes = await fetch(`/api/residents/${userData.user.resident.id}`);
              const resJson = await resRes.json();
              if (resJson.success) {
                setResidentData(resJson.resident);
              }
            }
          } else {
            const [occRes, structRes, resRes, leaveRes, compRes, maintRes, feesRes, auditRes] =
              await Promise.all([
                fetch('/api/reports?type=occupancy'),
                fetch('/api/structure'),
                fetch('/api/residents'),
                fetch('/api/leave?status=PENDING'),
                fetch('/api/complaints?status=OPEN'),
                fetch('/api/maintenance?status=PENDING'),
                fetch('/api/fees'),
                fetch('/api/audit?limit=6'),
              ]);

            const [
              occData,
              structData,
              residentsData,
              leavesData,
              complaintsData,
              maintenanceData,
              feesData,
              auditData,
            ] = await Promise.all([
              occRes.json(),
              structRes.json(),
              resRes.json(),
              leaveRes.json(),
              compRes.json(),
              maintRes.json(),
              feesRes.json(),
              auditRes.json(),
            ]);

            const structureList = structData?.structure || [];
            const totalBuildings = structureList.length;
            const totalBlocks = structureList.reduce(
              (sum: number, hostel: any) => sum + (hostel.blocks?.length || 0),
              0
            );

            const residentsList = residentsData?.residents || [];
            const feeList = feesData?.feeRecords || [];
            const dueFeeCount = feeList.filter((f: any) => Number(f.balance || 0) > 0).length;

            setStats({
              totalResidents: residentsList.length,
              totalBuildings,
              totalBlocks,
              totalBuildingsAndBlocks: totalBuildings + totalBlocks,
              totalBeds: occData.data?.totalBeds || 0,
              occupiedBeds: occData.data?.occupiedBeds || 0,
              availableBeds: occData.data?.availableBeds || 0,
              occupancyPercentage: occData.data?.occupancyPercentage || 0,
              pendingLeaves: leavesData.requests?.length || 0,
              openComplaints: complaintsData.complaints?.length || 0,
              pendingMaintenance: maintenanceData.requests?.length || 0,
              dueFeeCount,
              wardenScope: structData?.wardenScope || residentsData?.wardenScope || null,
            });

            if (auditData.success) {
              setRecentActivities(auditData.logs || []);
            }
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-[#F43F5E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
          Loading live hostel workspace...
        </p>
      </div>
    );
  }

  if (!currentUser) return null;

  /* ========================================================================= */
  /* STUDENT RESIDENT COMMAND OVERVIEW (MATCHING FLAGSHIP SAAS LAYOUT)         */
  /* ========================================================================= */
  if (currentUser.role === 'RESIDENT') {
    const activeAlloc = residentData?.allocations?.find((a: any) => a.status === 'ACTIVE');
    const feeRecords = residentData?.feeRecords || [];
    const totalBilled = feeRecords.reduce((acc: number, f: any) => acc + Number(f.totalAmount || 0), 0);
    const totalPaid = feeRecords.reduce((acc: number, f: any) => acc + Number(f.amountPaid || 0), 0);
    const totalDue = feeRecords.reduce((acc: number, f: any) => acc + Number(f.balance || 0), 0);
    const feePaidPct = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 100;

    const leaveRequests = residentData?.leaveRequests || [];
    const pendingLeaves = leaveRequests.filter((l: any) => l.status === 'PENDING').length;

    const complaints = residentData?.complaints || [];
    const openComplaints = complaints.filter(
      (c: any) => c.status === 'OPEN' || c.status === 'IN_PROGRESS'
    ).length;

    const maintenanceRequests = residentData?.maintenanceRequests || [];
    const openMaintenance = maintenanceRequests.filter(
      (m: any) => m.status === 'PENDING' || m.status === 'IN_PROGRESS'
    ).length;

    const roomLabel = activeAlloc
      ? `${activeAlloc.bed?.room?.roomNumber || '-'} · ${activeAlloc.bed?.bedNumber || '-'}`
      : 'Unassigned';
    const blockName = activeAlloc?.bed?.room?.floor?.block?.name || 'No Block';
    const hostelName = activeAlloc?.bed?.room?.floor?.block?.hostel?.name || 'Select block';

    const studentFeed: FeedItem[] = [
      ...leaveRequests.map((l: any) => ({
        id: `leave-${l.id}`,
        title: `${l.passType === 'DAY_PASS' ? 'Day Pass' : 'Home Pass'} (${l.status})`,
        detail: l.reason || 'Outing pass',
        tone: (l.status === 'APPROVED' ? 'emerald' : l.status === 'REJECTED' ? 'rose' : 'amber') as Tone,
        icon: CalendarDays,
        time: formatRelativeTime(l.createdAt),
        ts: new Date(l.createdAt).getTime(),
      })),
      ...complaints.map((c: any) => ({
        id: `comp-${c.id}`,
        title: `Complaint (${c.status})`,
        detail: c.title || c.category,
        tone: (c.status === 'RESOLVED' ? 'emerald' : 'rose') as Tone,
        icon: MessageSquareWarning,
        time: formatRelativeTime(c.createdAt),
        ts: new Date(c.createdAt).getTime(),
      })),
      ...maintenanceRequests.map((m: any) => ({
        id: `maint-${m.id}`,
        title: `Maintenance (${m.status})`,
        detail: m.location || m.category,
        tone: 'indigo' as Tone,
        icon: Wrench,
        time: formatRelativeTime(m.createdAt),
        ts: new Date(m.createdAt).getTime(),
      })),
    ]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 4);

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-[#F4F4F5]">
            {greeting}, <span className="text-[#F43F5E]">{currentUser.name}</span>{' '}
            <span aria-hidden="true">👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A1A1AA] mt-1">
            Roll No:{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-[#F4F4F5]">
              {residentData?.studentId || currentUser.username}
            </span>{' '}
            {residentData?.department ? `• ${residentData.department}` : ''}{' '}
            &mdash; manage your room, passes, fees, and campus support in one place.
          </p>
        </div>

        <HeroBanner
          titlePrimary="Hostel Living"
          titleAccent="Simplified"
          badgeText={
            activeAlloc
              ? `${hostelName} • ${blockName} • ${activeAlloc.checkInDate ? 'Checked In' : 'Allocated'}`
              : 'Student Residence Portal'
          }
          subtitle="Check your room allocation, connect with block mates, apply for Home or Day Passes, and track fee dues."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            href="/dashboard/choose-block"
            label="Room & Bed"
            value={roomLabel}
            sublabel={activeAlloc ? (activeAlloc.checkInDate ? 'Checked In' : 'Allocated') : 'Choose bed'}
            sublabelEmerald={Boolean(activeAlloc)}
            icon={BedDouble}
            tone="rose"
          />
          <KpiCard
            href="/dashboard/block-mates"
            label="Assigned Block"
            value={blockName}
            sublabel={hostelName}
            icon={Building2}
            tone="indigo"
          />
          <KpiCard
            href="/dashboard/fees"
            label="Fee Balance"
            value={formatCurrency(totalDue)}
            sublabel={totalDue === 0 ? 'All clear' : `of ${formatCurrency(totalBilled)}`}
            sublabelEmerald={totalDue === 0}
            icon={CreditCard}
            tone="emerald"
          />
          <KpiCard
            href="/dashboard/leave"
            label="Active Requests"
            value={pendingLeaves + openComplaints}
            sublabel={`${pendingLeaves} Pass · ${openComplaints} Tickets`}
            icon={CalendarDays}
            tone="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <QuickActionsCard
            actions={[
              { label: 'My Block & Bed', href: '/dashboard/choose-block', icon: BedDouble, tone: 'rose' },
              { label: 'Home / Day Pass', href: '/dashboard/leave', icon: CalendarDays, tone: 'indigo' },
              { label: 'Raise Complaint', href: '/dashboard/complaints', icon: MessageSquareWarning, tone: 'amber' },
              { label: 'Block Mates', href: '/dashboard/block-mates', icon: Users, tone: 'emerald' },
            ]}
          />

          <DonutRingCard
            title="Fee Payment Status"
            icon={CreditCard}
            actionLabel="Receipts & Dues"
            actionHref="/dashboard/fees"
            percentage={feePaidPct}
            centerSublabel={totalBilled > 0 ? 'Paid' : 'Cleared'}
            hasData={totalBilled > 0}
            primaryLabel="Paid Amount"
            primaryValue={formatCurrency(totalPaid)}
            secondaryLabel="Balance Due"
            secondaryValue={formatCurrency(totalDue)}
            totalLabel="Total Billed"
            totalValue={formatCurrency(totalBilled)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <ActivityFeedCard
            title="Recent Activities"
            viewAllHref="/dashboard/leave"
            items={studentFeed}
            emptyText="No recent passes, complaints, or repair tickets yet."
          />

          <AlertsPanelCard
            title="Stay Status & Alerts"
            viewAllHref="/dashboard/choose-block"
            rows={[
              activeAlloc
                ? {
                    label: `Assigned: Room ${activeAlloc.bed?.room?.roomNumber} • Bed ${activeAlloc.bed?.bedNumber} (${blockName})`,
                    href: '/dashboard/choose-block',
                    icon: CheckCircle2,
                    tone: 'emerald',
                  }
                : {
                    label: 'Action Required: Choose Your Hostel Block & Bed',
                    href: '/dashboard/choose-block',
                    icon: AlertCircle,
                    tone: 'rose',
                  },
              {
                label: `${openComplaints} Open Complaint${openComplaints === 1 ? '' : 's'}`,
                href: '/dashboard/complaints',
                icon: AlertTriangle,
                tone: openComplaints > 0 ? 'rose' : 'amber',
              },
              {
                label: `${pendingLeaves} Pending Home / Day Pass${pendingLeaves === 1 ? '' : 'es'}`,
                href: '/dashboard/leave',
                icon: CalendarDays,
                tone: 'amber',
              },
              {
                label:
                  totalDue > 0
                    ? `Fee Balance Due: ${formatCurrency(totalDue)}`
                    : `Maintenance Updates (${openMaintenance})`,
                href: totalDue > 0 ? '/dashboard/fees' : '/dashboard/maintenance',
                icon: totalDue > 0 ? CreditCard : Wrench,
                tone: 'emerald',
              },
            ]}
          />
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* ADMIN & WARDEN EXECUTIVE COMMAND OVERVIEW                                 */
  /* ========================================================================= */
  const isWarden = currentUser.role === 'WARDEN';
  const wardenAssignments = stats?.wardenScope?.assignments || [];
  const wardenScopeSummary =
    wardenAssignments.length > 0
      ? wardenAssignments
          .map((a: any) =>
            a.blockName ? `${a.hostelName} • ${a.blockName}` : `${a.hostelName} (All Blocks)`
          )
          .join(', ')
      : null;

  const displayName = currentUser.role === 'ADMIN' ? 'Administrator' : currentUser.name;
  const openComplaintsCount = stats?.openComplaints || 0;
  const pendingMaintCount = stats?.pendingMaintenance || 0;
  const dueFeeCount = stats?.dueFeeCount || 0;
  const pendingLeavesCount = stats?.pendingLeaves || 0;

  const staffFeed: FeedItem[] = recentActivities.map(formatAuditEntry);

  const staffQuickActions: QuickActionItem[] = isWarden
    ? [
        { label: 'Allocate Bed', href: '/dashboard/allocations', icon: BedDouble, tone: 'rose' },
        { label: 'Review Passes', href: '/dashboard/leave', icon: CalendarDays, tone: 'indigo' },
        { label: 'Raise Complaint', href: '/dashboard/complaints', icon: MessageSquareWarning, tone: 'amber' },
        { label: 'Manage Beds', href: '/dashboard/structure', icon: Building2, tone: 'emerald' },
      ]
    : [
        { label: 'Allocate Bed', href: '/dashboard/allocations', icon: BedDouble, tone: 'rose' },
        { label: 'Issue Day Pass', href: '/dashboard/leave', icon: CalendarDays, tone: 'indigo' },
        { label: 'Raise Complaint', href: '/dashboard/complaints', icon: MessageSquareWarning, tone: 'amber' },
        { label: 'Add Resident', href: '/dashboard/residents', icon: UserPlus, tone: 'emerald' },
      ];

  const alertRows: AlertRowItem[] = [
    ...(isWarden && !wardenScopeSummary
      ? [
          {
            label: 'No Building or Block Assigned Yet — Contact Admin',
            href: '/dashboard/structure',
            icon: AlertCircle,
            tone: 'rose' as Tone,
          },
        ]
      : []),
    {
      label: `${openComplaintsCount} Pending Complaint${openComplaintsCount === 1 ? '' : 's'}`,
      href: '/dashboard/complaints',
      icon: AlertCircle,
      tone: 'rose',
    },
    {
      label: `${pendingMaintCount} Maintenance Request${pendingMaintCount === 1 ? '' : 's'}`,
      href: '/dashboard/maintenance',
      icon: AlertTriangle,
      tone: 'amber',
    },
    {
      label: `Fee Due Reminders (${dueFeeCount})`,
      href: '/dashboard/fees',
      icon: CreditCard,
      tone: 'emerald',
    },
    ...(pendingLeavesCount > 0
      ? [
          {
            label: `${pendingLeavesCount} Pending Home / Day Pass${pendingLeavesCount === 1 ? '' : 'es'}`,
            href: '/dashboard/leave',
            icon: CheckCircle2,
            tone: 'indigo' as Tone,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-[#F4F4F5]">
          {greeting}, <span className="text-[#F43F5E]">{displayName}</span>{' '}
          <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A1A1AA] mt-1">
          {isWarden
            ? wardenScopeSummary
              ? `Assigned Scope: ${wardenScopeSummary} — manage block residents, passes, beds, and services in one place.`
              : 'Warden Operations Desk — awaiting building or block assignment from Administrator.'
            : 'Manage hostel residents, accommodation, services and reports — all in one place.'}
        </p>
      </div>

      <HeroBanner
        titlePrimary={isWarden ? 'Warden Operations' : 'Hostel Management'}
        titleAccent="Simplified"
        badgeText={isWarden ? (wardenScopeSummary ? `Scope: ${wardenScopeSummary}` : 'Warden Portal') : undefined}
        subtitle={
          isWarden
            ? 'Supervise resident check-ins, room capacity, Home & Day Passes, and grievances within your assigned blocks.'
            : 'A complete solution for hostel accommodation, services, and administration.'
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          href="/dashboard/residents"
          label={isWarden ? 'Block Residents' : 'Total Residents'}
          value={stats?.totalResidents ?? 0}
          sublabel={`${stats?.occupiedBeds ?? 0} housed`}
          sublabelEmerald
          icon={BedDouble}
          tone="rose"
        />
        <KpiCard
          href="/dashboard/structure"
          label={isWarden ? 'Assigned Blocks' : 'Buildings & Blocks'}
          value={isWarden ? (stats?.totalBlocks ?? 0) : (stats?.totalBuildingsAndBlocks ?? 0)}
          sublabel={`${stats?.totalBuildings ?? 0}B · ${stats?.totalBlocks ?? 0} Blk`}
          icon={Building2}
          tone="indigo"
        />
        <KpiCard
          href="/dashboard/availability"
          label="Beds Available"
          value={stats?.availableBeds ?? 0}
          sublabel={`of ${stats?.totalBeds ?? 0} beds`}
          icon={LayoutGrid}
          tone="emerald"
        />
        <KpiCard
          href="/dashboard/allocations"
          label="Occupancy Rate"
          value={`${stats?.occupancyPercentage ?? 0}%`}
          icon={Users}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <QuickActionsCard actions={staffQuickActions} />

        <DonutRingCard
          title={isWarden ? 'Block Occupancy' : 'Hostel Occupancy'}
          icon={DoorOpen}
          actionLabel="Bed Matrix"
          actionHref="/dashboard/availability"
          percentage={stats?.occupancyPercentage ?? 0}
          centerSublabel="Occupied"
          hasData={(stats?.totalBeds ?? 0) > 0}
          primaryLabel="Occupied"
          primaryValue={stats?.occupiedBeds ?? 0}
          secondaryLabel="Available"
          secondaryValue={stats?.availableBeds ?? 0}
          totalLabel="Total Beds"
          totalValue={stats?.totalBeds ?? 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <ActivityFeedCard
          title="Recent Activities"
          viewAllHref="/dashboard/audit"
          items={staffFeed}
          emptyText="No recent system activity recorded yet."
        />

        <AlertsPanelCard title="Upcoming & Alerts" viewAllHref="/dashboard/reports" rows={alertRows} />
      </div>
    </div>
  );
}
