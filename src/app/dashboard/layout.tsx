'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  LayoutDashboard,
  Users,
  Grid3X3,
  CheckSquare,
  CreditCard,
  CalendarDays,
  MessageSquareWarning,
  Wrench,
  UserCheck,
  Search,
  FileBarChart,
  History,
  Shield,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Settings,
  Sun,
  Moon,
  Command,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsUpDown,
} from 'lucide-react';

interface CurrentUser {
  userId: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'WARDEN' | 'RESIDENT';
  resident?: any;
}

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Command Overview',
  '/dashboard/choose-block': 'Choose Block & Room',
  '/dashboard/block-mates': 'Block Mates',
  '/dashboard/residents': 'Residents',
  '/dashboard/structure': 'Buildings & Blocks',
  '/dashboard/availability': 'Bed Availability',
  '/dashboard/allocations': 'Bed Allocations',
  '/dashboard/fees': 'Fee Management',
  '/dashboard/leave': 'Home & Day Passes',
  '/dashboard/complaints': 'Complaints',
  '/dashboard/maintenance': 'Maintenance',
  '/dashboard/visitors': 'Visitor Records',
  '/dashboard/search': 'Global Search',
  '/dashboard/reports': 'Reports & CSV',
  '/dashboard/audit': 'Audit Trail',
  '/dashboard/users': 'Users & Wardens',
  '/dashboard/settings': 'Profile & Settings',
};

function formatRoleLabel(role: CurrentUser['role']) {
  if (role === 'ADMIN') return 'Admin';
  if (role === 'WARDEN') return 'Warden';
  return 'Student';
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Adaptive sidebar & UI states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isTabletViewport, setIsTabletViewport] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);

  // Notifications, Profile Account Menu, Search Command Palette, Theme
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showTopProfileMenu, setShowTopProfileMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [selectedCmdIndex, setSelectedCmdIndex] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const loadNotifications = useCallback(() => {
    fetch('/api/notifications', { credentials: 'include', cache: 'no-store' })
      .then((res) => {
        if (res.status === 401) {
          window.location.assign('/login?expired=1');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data && data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      })
      .catch(() => {});
  }, []);

  // Global 401 session-expiry guard & live tab focus re-check
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await originalFetch(input, init);
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
      if (
        response.status === 401 &&
        url.includes('/api/') &&
        !url.includes('/api/auth/login') &&
        !url.includes('/api/auth/activate-student')
      ) {
        window.location.assign('/login?expired=1');
      }
      return response;
    };

    const recheckSession = () => {
      if (document.visibilityState === 'hidden') return;
      originalFetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
        .then((r) => {
          if (r.status === 401) {
            window.location.assign('/login?expired=1');
          }
        })
        .catch(() => {});
    };

    window.addEventListener('focus', recheckSession);
    document.addEventListener('visibilitychange', recheckSession);

    return () => {
      window.fetch = originalFetch;
      window.removeEventListener('focus', recheckSession);
      document.removeEventListener('visibilitychange', recheckSession);
    };
  }, []);

  // Hydrate theme, persisted sidebar state, responsive tablet rail detection, and user session
  useEffect(() => {
    if (document.documentElement.classList.contains('light')) {
      setTheme('light');
    } else {
      setTheme('dark');
    }

    try {
      if (localStorage.getItem('hms_sidebar_collapsed') === 'true') {
        setSidebarCollapsed(true);
      }
    } catch {}

    const syncViewport = () => {
      const w = window.innerWidth;
      setIsTabletViewport(w >= 768 && w < 1024);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);

    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
        } else {
          router.push('/login');
        }
      })
      .catch(() => {
        router.push('/login');
      })
      .finally(() => setLoading(false));

    return () => window.removeEventListener('resize', syncViewport);
  }, [router]);

  // Close transient menus and refresh notifications on route transitions
  useEffect(() => {
    setMobileMenuOpen(false);
    setShowProfileMenu(false);
    setShowTopProfileMenu(false);
    setTooltip(null);
    loadNotifications();
  }, [pathname, loadNotifications]);

  // Periodic live notification sync every 30s
  useEffect(() => {
    const id = setInterval(() => {
      loadNotifications();
    }, 30000);
    return () => clearInterval(id);
  }, [loadNotifications]);

  // Ctrl+K / Cmd+K Command Palette & Escape global shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
        setSelectedCmdIndex(0);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowProfileMenu(false);
        setShowTopProfileMenu(false);
        setShowNotifications(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hms_sidebar_collapsed', String(next));
      } catch {}
      setTooltip(null);
      return next;
    });
  };

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('hms_theme', nextTheme);
    } catch {}
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MARK_ALL_READ' }),
      });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  const handleOpenNotifications = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) loadNotifications();
      return next;
    });
    setShowProfileMenu(false);
    setShowTopProfileMenu(false);
  };

  const handleNotificationClick = async (n: any) => {
    if (!n.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)));
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MARK_READ', id: n.id }),
      }).catch(() => {});
    }
    setShowNotifications(false);
    if (n.link) {
      router.push(n.link);
    }
  };

  const handleLogout = async () => {
    setShowProfileMenu(false);
    setShowTopProfileMenu(false);
    setMobileMenuOpen(false);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Proceed with hard navigation even if network drops
    } finally {
      window.location.assign('/login');
    }
  };

  const showFloatingTooltip = (e: React.SyntheticEvent<HTMLElement>, label: string) => {
    if (!isIconRail || mobileMenuOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideFloatingTooltip = () => setTooltip(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#F43F5E] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#A1A1AA] tracking-wide">Loading Hostel MS Pro...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  // Compact icon rail applies on tablet (768-1023px) OR when desktop sidebar is collapsed
  const isIconRail = isTabletViewport || sidebarCollapsed;

  const navItems = [
    {
      label: 'Command Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
      group: 'OVERVIEW',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Choose Block & Room',
      href: '/dashboard/choose-block',
      icon: Building2,
      group: 'ACCOMMODATION',
      roles: ['RESIDENT'],
    },
    {
      label: 'Block Mates',
      href: '/dashboard/block-mates',
      icon: Users,
      group: 'ACCOMMODATION',
      roles: ['RESIDENT'],
    },
    {
      label: 'Residents',
      href: '/dashboard/residents',
      icon: Users,
      group: 'ACCOMMODATION',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Buildings & Blocks',
      href: '/dashboard/structure',
      icon: Building2,
      group: 'ACCOMMODATION',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Bed Availability',
      href: '/dashboard/availability',
      icon: Grid3X3,
      group: 'ACCOMMODATION',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Bed Allocations',
      href: '/dashboard/allocations',
      icon: CheckSquare,
      group: 'ACCOMMODATION',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Home & Day Passes',
      href: '/dashboard/leave',
      icon: CalendarDays,
      group: 'SERVICES',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Fee Management',
      href: '/dashboard/fees',
      icon: CreditCard,
      group: 'SERVICES',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Complaints',
      href: '/dashboard/complaints',
      icon: MessageSquareWarning,
      group: 'SERVICES',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Maintenance',
      href: '/dashboard/maintenance',
      icon: Wrench,
      group: 'SERVICES',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Visitor Records',
      href: '/dashboard/visitors',
      icon: UserCheck,
      group: 'SERVICES',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Users & Wardens',
      href: '/dashboard/users',
      icon: Shield,
      group: 'SYSTEM',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Reports & CSV',
      href: '/dashboard/reports',
      icon: FileBarChart,
      group: 'SYSTEM',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Global Search',
      href: '/dashboard/search',
      icon: Search,
      group: 'SYSTEM',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Audit Trail',
      href: '/dashboard/audit',
      icon: History,
      group: 'SYSTEM',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Settings',
      href: '/dashboard/settings',
      icon: Settings,
      group: 'SYSTEM',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
  ];

  const allowedNavItems = navItems.filter((item) => item.roles.includes(user.role));
  const navGroups = [
    { key: 'OVERVIEW', title: 'Overview', alwaysExpanded: true },
    { key: 'ACCOMMODATION', title: 'Accommodation', alwaysExpanded: false },
    { key: 'SERVICES', title: 'Campus Services', alwaysExpanded: false },
    { key: 'SYSTEM', title: user.role === 'RESIDENT' ? 'Account' : 'System & Reports', alwaysExpanded: false },
  ];

  const isStaff = user.role === 'ADMIN' || user.role === 'WARDEN';
  const isRouteAllowed =
    isStaff ||
    allowedNavItems.some((item) =>
      item.href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname === item.href || pathname.startsWith(item.href + '/')
    );

  const currentTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith('/dashboard/residents/') ? 'Resident Dossier' : 'Hostel Portal');

  const filteredCommands = allowedNavItems.filter((item) =>
    item.label.toLowerCase().includes(commandQuery.trim().toLowerCase())
  );

  const renderNavLink = (item: (typeof navItems)[number], compactRail: boolean) => {
    const Icon = item.icon;
    const isActive =
      item.href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname === item.href || pathname.startsWith(item.href + '/');

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileMenuOpen(false)}
        onMouseEnter={(e) => showFloatingTooltip(e, item.label)}
        onMouseLeave={hideFloatingTooltip}
        onFocus={(e) => showFloatingTooltip(e, item.label)}
        onBlur={hideFloatingTooltip}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative flex items-center rounded-xl text-[13px] transition-all duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60 ${
          compactRail ? 'justify-center h-10 w-10 mx-auto' : 'gap-2.5 px-2.5 py-2 min-h-[38px]'
        } ${
          isActive
            ? 'bg-[#F43F5E]/10 text-[#F4F4F5] font-medium'
            : 'text-[#A1A1AA] hover:bg-[#1C1C22] hover:text-[#F4F4F5]'
        }`}
      >
        {/* Thin Crimson Left Accent Bar */}
        {isActive && (
          <span
            aria-hidden="true"
            className={`absolute bg-[#F43F5E] rounded-full ${
              compactRail ? 'left-0 top-2.5 bottom-2.5 w-[3px]' : 'left-0 top-2 bottom-2 w-[3px]'
            }`}
          />
        )}

        <Icon
          strokeWidth={1.75}
          className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 motion-reduce:transition-none group-hover:scale-105 ${
            isActive ? 'text-[#F43F5E]' : 'text-[#A1A1AA] group-hover:text-[#F4F4F5]'
          }`}
        />

        {!compactRail && <span className="truncate flex-1">{item.label}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 dark:bg-[#09090B] text-slate-900 dark:text-[#F4F4F5] flex flex-col md:flex-row">
      {/* Click-outside backdrop for Account dropdown */}
      {showProfileMenu && (
        <div className="fixed inset-0 z-30" onClick={() => setShowProfileMenu(false)} />
      )}

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] md:hidden transition-opacity duration-200"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ===================================================================== */}
      {/* ADAPTIVE FLOATING SAAS SIDEBAR (Desktop 264/76px | Tablet 76px Rail)   */}
      {/* ===================================================================== */}
      <div
        className={`hidden md:block flex-shrink-0 p-3 pr-0 transition-[width] duration-200 ease-out motion-reduce:transition-none ${
          isIconRail ? 'w-[88px]' : 'w-[276px]'
        }`}
      >
        <aside
          aria-label="Primary Sidebar Navigation"
          className="sticky top-3 z-40 h-[calc(100vh-1.5rem)] w-full rounded-2xl bg-[#111115] border border-[#27272A] flex flex-col justify-between shadow-[0_12px_40px_-15px_rgba(0,0,0,0.75)] overflow-visible"
        >
          {/* Top: Minimal Branding + Collapse Toggle */}
          <div className="p-3 pb-2 space-y-3">
            <div className={`flex items-center ${isIconRail ? 'justify-center' : 'justify-between gap-2'}`}>
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60 rounded-lg"
                onMouseEnter={(e) => showFloatingTooltip(e, 'Hostel MS Pro')}
                onMouseLeave={hideFloatingTooltip}
              >
                <div className="w-8 h-8 rounded-lg bg-[#1C1C22] border border-[#27272A] flex items-center justify-center flex-shrink-0 relative">
                  <Building2 strokeWidth={1.75} className="w-4 h-4 text-[#F4F4F5]" />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#F43F5E] ring-2 ring-[#111115]" />
                </div>
                {!isIconRail && (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-[13px] tracking-tight text-[#F4F4F5] truncate">
                      Hostel MS
                    </span>
                    <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F43F5E]/12 text-[#F43F5E] border border-[#F43F5E]/25">
                      PRO
                    </span>
                  </div>
                )}
              </Link>

              {/* Smooth Collapse / Expand Button (Desktop lg+) */}
              {!isIconRail && (
                <button
                  type="button"
                  onClick={toggleSidebarCollapse}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="hidden lg:flex w-7 h-7 items-center justify-center rounded-lg text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#1C1C22] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60"
                >
                  <PanelLeftClose strokeWidth={1.75} className="w-4 h-4" />
                </button>
              )}
            </div>

            {isIconRail && !isTabletViewport && (
              <button
                type="button"
                onClick={toggleSidebarCollapse}
                onMouseEnter={(e) => showFloatingTooltip(e, 'Expand sidebar')}
                onMouseLeave={hideFloatingTooltip}
                aria-label="Expand sidebar"
                className="hidden lg:flex w-10 h-8 mx-auto items-center justify-center rounded-lg text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#1C1C22] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60"
              >
                <PanelLeftOpen strokeWidth={1.75} className="w-4 h-4" />
              </button>
            )}

            {/* Integrated Search / Command Palette Trigger (Ctrl+K / Cmd+K) */}
            <button
              type="button"
              onClick={() => {
                setShowCommandPalette(true);
                setSelectedCmdIndex(0);
              }}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Search (Ctrl + K)')}
              onMouseLeave={hideFloatingTooltip}
              aria-label="Open Global Search Command Palette"
              className={`flex items-center rounded-xl bg-[#1C1C22] border border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA] hover:text-[#F4F4F5] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60 ${
                isIconRail ? 'w-10 h-9 justify-center mx-auto' : 'w-full justify-between px-2.5 py-1.5 text-xs'
              }`}
            >
              <span className="flex items-center gap-2">
                <Search strokeWidth={1.75} className="w-3.5 h-3.5 text-[#A1A1AA]" />
                {!isIconRail && <span>Search...</span>}
              </span>
              {!isIconRail && (
                <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-[#A1A1AA] bg-[#111115] border border-[#27272A] rounded">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              )}
            </button>
          </div>

          {/* Middle: Independently Collapsible Navigation Groups */}
          <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
            {navGroups.map((group) => {
              const items = allowedNavItems.filter((i) => i.group === group.key);
              if (items.length === 0) return null;

              const isGroupCollapsed = Boolean(collapsedGroups[group.key]);

              return (
                <div key={group.key} className="space-y-1">
                  {isIconRail ? (
                    group.key !== 'OVERVIEW' && (
                      <div className="my-2 mx-auto w-6 h-px bg-[#27272A]" aria-hidden="true" />
                    )
                  ) : group.alwaysExpanded ? (
                    <div className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                      {group.title}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={!isGroupCollapsed}
                      className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#A1A1AA] transition-colors duration-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/50"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        className={`w-3 h-3 transition-transform duration-200 motion-reduce:transition-none ${
                          isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </button>
                  )}

                  {(isIconRail || group.alwaysExpanded || !isGroupCollapsed) && (
                    <div className="space-y-0.5">
                      {items.map((item) => renderNavLink(item, isIconRail))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Bottom: Administrator Profile & Account Dropdown */}
          <div className="p-2.5 border-t border-[#27272A] relative">
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowTopProfileMenu(false);
                setShowNotifications(false);
              }}
              onMouseEnter={(e) => showFloatingTooltip(e, `${user.name} (${formatRoleLabel(user.role)})`)}
              onMouseLeave={hideFloatingTooltip}
              aria-expanded={showProfileMenu}
              aria-label="Account Menu"
              className={`w-full flex items-center rounded-xl p-1.5 hover:bg-[#1C1C22] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60 ${
                isIconRail ? 'justify-center' : 'justify-between gap-2.5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#1C1C22] border border-[#27272A] text-[#F4F4F5] flex items-center justify-center text-xs font-semibold flex-shrink-0">
                  {user.name.charAt(0)}
                </div>
                {!isIconRail && (
                  <div className="text-left min-w-0">
                    <p className="text-xs font-medium text-[#F4F4F5] truncate leading-tight">{user.name}</p>
                    <p className="text-[11px] text-[#A1A1AA] truncate leading-tight mt-0.5">
                      {formatRoleLabel(user.role)}
                    </p>
                  </div>
                )}
              </div>
              {!isIconRail && <ChevronsUpDown className="w-3.5 h-3.5 text-[#A1A1AA] flex-shrink-0" />}
            </button>

            {/* Account Dropdown anchored neatly above bottom profile */}
            {showProfileMenu && (
              <div
                className={`absolute bottom-full mb-2 z-50 w-56 rounded-xl bg-[#111115] border border-[#27272A] shadow-2xl overflow-hidden py-1.5 text-xs ${
                  isIconRail ? 'left-full ml-2 bottom-0 mb-0' : 'left-2.5 right-2.5 w-auto'
                }`}
              >
                <div className="px-3.5 py-2 border-b border-[#27272A]">
                  <p className="font-medium text-[#F4F4F5] truncate">{user.name}</p>
                  <p className="font-mono text-[11px] text-[#A1A1AA]">@{user.username}</p>
                </div>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#1C1C22] transition-colors"
                >
                  <Settings strokeWidth={1.75} className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>Profile &amp; Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setShowProfileMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#1C1C22] transition-colors text-left"
                >
                  {theme === 'dark' ? (
                    <Sun strokeWidth={1.75} className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  ) : (
                    <Moon strokeWidth={1.75} className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  )}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
                <div className="my-1 border-t border-[#27272A]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[#F43F5E] hover:bg-[#F43F5E]/10 font-medium text-left transition-colors"
                >
                  <LogOut strokeWidth={1.75} className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE SLIDE-OUT NAVIGATION DRAWER (< 768px)                          */}
      {/* ===================================================================== */}
      <aside
        aria-label="Mobile Navigation Drawer"
        className={`fixed inset-y-2 left-2 z-50 w-[280px] max-w-[calc(100vw-1rem)] rounded-2xl bg-[#111115] border border-[#27272A] flex flex-col justify-between shadow-2xl transform transition-transform duration-200 ease-out motion-reduce:transition-none md:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-[110%]'
        }`}
      >
        <div className="p-3.5 border-b border-[#27272A] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1C1C22] border border-[#27272A] flex items-center justify-center relative">
              <Building2 strokeWidth={1.75} className="w-4 h-4 text-[#F4F4F5]" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#F43F5E] ring-2 ring-[#111115]" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-[#F4F4F5]">Hostel MS</span>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F43F5E]/12 text-[#F43F5E] border border-[#F43F5E]/25">
                PRO
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close Navigation Drawer"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#1C1C22]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 pb-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setShowCommandPalette(true);
            }}
            className="w-full min-h-[44px] flex items-center justify-between px-3 rounded-xl bg-[#1C1C22] border border-[#27272A] text-xs text-[#A1A1AA]"
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4" />
              <span>Search modules &amp; records...</span>
            </span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
          {navGroups.map((group) => {
            const items = allowedNavItems.filter((i) => i.group === group.key);
            if (items.length === 0) return null;
            return (
              <div key={group.key} className="space-y-1">
                <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === '/dashboard'
                        ? pathname === '/dashboard'
                        : pathname === item.href || pathname.startsWith(item.href + '/');
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`relative flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm transition-colors ${
                          isActive
                            ? 'bg-[#F43F5E]/10 text-[#F4F4F5] font-medium'
                            : 'text-[#A1A1AA] hover:bg-[#1C1C22] hover:text-[#F4F4F5]'
                        }`}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#F43F5E]" />
                        )}
                        <Icon
                          strokeWidth={1.75}
                          className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#F43F5E]' : 'text-[#A1A1AA]'}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#27272A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#1C1C22] border border-[#27272A] text-[#F4F4F5] flex items-center justify-center text-xs font-semibold flex-shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F4F4F5] truncate">{user.name}</p>
              <p className="text-[11px] text-[#A1A1AA] truncate">{formatRoleLabel(user.role)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign Out"
            className="min-h-[44px] px-3 rounded-xl bg-[#F43F5E]/10 text-[#F43F5E] text-xs font-medium flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* MAIN CONTENT WORKSPACE                                                */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full">
        {/* Clean Minimal SaaS Top Utility Header */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-[#27272A] bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Toggle Menu"
              className="md:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center rounded-xl text-slate-600 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:bg-[#1C1C22]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
              <Link
                href="/dashboard"
                className="text-slate-500 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] transition-colors whitespace-nowrap"
              >
                Hostel MS
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#71717A] flex-shrink-0" />
              <span className="font-medium text-slate-900 dark:text-[#F4F4F5] truncate">{currentTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowCommandPalette(true);
                setSelectedCmdIndex(0);
              }}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-slate-300 dark:hover:border-[#3F3F46] text-xs text-slate-500 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] transition-colors"
              title="Open Quick Command Search (Ctrl + K)"
            >
              <Search strokeWidth={1.75} className="w-3.5 h-3.5" />
              <span>Quick Jump</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-[#1C1C22] border border-slate-200 dark:border-[#27272A] rounded">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-slate-300 dark:hover:border-[#3F3F46] text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] transition-colors"
            >
              {theme === 'dark' ? <Sun strokeWidth={1.75} className="w-4 h-4" /> : <Moon strokeWidth={1.75} className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleOpenNotifications}
              aria-label="Notifications"
              title="Notifications"
              className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-slate-300 dark:hover:border-[#3F3F46] text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] transition-colors"
            >
              <Bell strokeWidth={1.75} className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#F43F5E] text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Top-Right User Avatar Dropdown + Quick Sign Out */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowTopProfileMenu((prev) => !prev);
                  setShowNotifications(false);
                  setShowProfileMenu(false);
                }}
                aria-label="User Profile Menu"
                aria-expanded={showTopProfileMenu}
                title={`${user.name} (${formatRoleLabel(user.role)})`}
                className="relative w-9 h-9 rounded-full bg-slate-200 dark:bg-[#1C1C22] border border-slate-300 dark:border-[#27272A] hover:border-[#F43F5E]/60 text-slate-900 dark:text-[#F4F4F5] flex items-center justify-center text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/60"
              >
                <span>{user.name.charAt(0).toUpperCase()}</span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#09090B]"
                />
              </button>

              {showTopProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowTopProfileMenu(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] shadow-2xl overflow-hidden py-1.5 text-xs z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100 dark:border-[#27272A]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-900 dark:text-[#F4F4F5] truncate">{user.name}</p>
                        <span className="px-1.5 py-0.5 rounded bg-[#F43F5E]/10 text-[#F43F5E] border border-[#F43F5E]/25 text-[9px] font-semibold uppercase tracking-wider">
                          {formatRoleLabel(user.role)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-500 dark:text-[#A1A1AA] mt-0.5">
                        @{user.username}
                      </p>
                    </div>
                    <Link
                      href="/dashboard/settings"
                      onClick={() => setShowTopProfileMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#1C1C22] transition-colors"
                    >
                      <Settings strokeWidth={1.75} className="w-3.5 h-3.5" />
                      <span>Profile &amp; Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        setShowTopProfileMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#1C1C22] transition-colors text-left"
                    >
                      {theme === 'dark' ? (
                        <Sun strokeWidth={1.75} className="w-3.5 h-3.5" />
                      ) : (
                        <Moon strokeWidth={1.75} className="w-3.5 h-3.5" />
                      )}
                      <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-[#27272A]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[#F43F5E] hover:bg-[#F43F5E]/10 font-semibold text-left transition-colors"
                    >
                      <LogOut strokeWidth={1.75} className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isRouteAllowed ? (
            children
          ) : (
            <div className="max-w-md mx-auto mt-16 p-8 rounded-2xl bg-[#111115] border border-[#27272A] text-center space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#F43F5E]/10 text-[#F43F5E] border border-[#F43F5E]/25 flex items-center justify-center mx-auto">
                <Shield strokeWidth={1.75} className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-[#F4F4F5]">Staff Access Only</h2>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                This module is restricted to Administrators and Wardens. Students have access to their personal portal.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#F43F5E] hover:bg-[#E11D48] text-white text-xs font-medium rounded-xl transition-colors"
              >
                <span>Return to Overview</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </main>
      </div>

      {/* Floating Unclipped Tooltip for Collapsed Rail Mode */}
      {tooltip && isIconRail && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="fixed -translate-y-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-[#1C1C22] border border-[#27272A] text-[11px] font-medium text-[#F4F4F5] shadow-xl pointer-events-none whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}

      {/* Unified Responsive Notification Popover */}
      {showNotifications && (
        <>
          <div className="fixed inset-0 z-40 bg-black/25" onClick={() => setShowNotifications(false)} />
          <div className="fixed right-3 top-14 sm:right-6 w-[calc(100vw-1.5rem)] max-w-sm bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] rounded-2xl shadow-2xl z-50 overflow-hidden">
            <div className="p-3.5 bg-slate-50 dark:bg-[#1C1C22]/70 border-b border-slate-200 dark:border-[#27272A] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
                <span className="font-semibold text-xs text-slate-900 dark:text-[#F4F4F5]">Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F43F5E]/15 text-[#F43F5E] text-[10px] font-semibold">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#F43F5E] hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 dark:text-[#A1A1AA] hover:text-slate-600 dark:hover:text-[#F4F4F5] p-0.5"
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#27272A]">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
                  All caught up! No notifications right now.
                </div>
              ) : (
                notifications.slice(0, 15).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left p-3.5 text-xs transition hover:bg-slate-50 dark:hover:bg-[#1C1C22] block ${
                      n.isRead
                        ? 'opacity-75'
                        : 'bg-rose-50/40 dark:bg-[#F43F5E]/5 border-l-2 border-l-[#F43F5E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-slate-900 dark:text-[#F4F4F5]">{n.title}</p>
                      {!n.isRead && <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] flex-shrink-0" />}
                    </div>
                    <p className="text-slate-600 dark:text-[#A1A1AA] text-[11px] mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-slate-400 dark:text-[#71717A] mt-1 block">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Professional Search Command Palette (Ctrl+K / Cmd+K) */}
      {showCommandPalette && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 p-4"
          onClick={() => setShowCommandPalette(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command Search Palette"
            className="w-full max-w-lg rounded-2xl bg-[#111115] border border-[#27272A] shadow-2xl overflow-hidden text-[#F4F4F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-[#27272A] flex items-center gap-2.5">
              <Search strokeWidth={1.75} className="w-4 h-4 text-[#A1A1AA]" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => {
                  setCommandQuery(e.target.value);
                  setSelectedCmdIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && filteredCommands.length > 0) {
                    e.preventDefault();
                    setSelectedCmdIndex((i) => (i + 1) % filteredCommands.length);
                  } else if (e.key === 'ArrowUp' && filteredCommands.length > 0) {
                    e.preventDefault();
                    setSelectedCmdIndex((i) => (i - 1 + filteredCommands.length) % filteredCommands.length);
                  } else if (isStaff && e.key === 'Enter' && commandQuery.trim() && filteredCommands.length === 0) {
                    setShowCommandPalette(false);
                    router.push(`/dashboard/search?q=${encodeURIComponent(commandQuery.trim())}`);
                  } else if (e.key === 'Enter' && filteredCommands.length > 0) {
                    const target = filteredCommands[selectedCmdIndex] || filteredCommands[0];
                    setShowCommandPalette(false);
                    router.push(target.href);
                  }
                }}
                placeholder="Type a command or search modules..."
                className="flex-1 bg-transparent text-sm text-[#F4F4F5] placeholder-[#71717A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCommandPalette(false)}
                className="px-2 py-0.5 text-[10px] font-mono bg-[#1C1C22] border border-[#27272A] text-[#A1A1AA] rounded hover:text-[#F4F4F5]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
              {filteredCommands.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedCmdIndex;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onMouseEnter={() => setSelectedCmdIndex(idx)}
                    onClick={() => {
                      setShowCommandPalette(false);
                      router.push(item.href);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                      isSelected
                        ? 'bg-[#F43F5E]/12 text-[#F4F4F5]'
                        : 'text-[#A1A1AA] hover:bg-[#1C1C22] hover:text-[#F4F4F5]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        strokeWidth={1.75}
                        className={`w-4 h-4 ${isSelected ? 'text-[#F43F5E]' : 'text-[#A1A1AA]'}`}
                      />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
                  </button>
                );
              })}
              {isStaff && commandQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCommandPalette(false);
                    router.push(`/dashboard/search?q=${encodeURIComponent(commandQuery.trim())}`);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-[#F43F5E] bg-[#F43F5E]/10 hover:bg-[#F43F5E]/15 transition-colors text-left mt-1"
                >
                  <span>Search database for &quot;{commandQuery}&quot;</span>
                  <Search className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
