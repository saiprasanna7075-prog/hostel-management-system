'use client';

import React, { useState, useEffect } from 'react';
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
  Settings,
  Sun,
  Moon,
  Command,
  ChevronDown,
  Sparkles,
} from 'lucide-react';

interface CurrentUser {
  userId: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'WARDEN' | 'RESIDENT';
  resident?: any;
}

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard Overview',
  '/dashboard/choose-block': 'Choose Hostel Block & Room',
  '/dashboard/block-mates': 'My Block & Building Directory',
  '/dashboard/residents': 'Resident Management',
  '/dashboard/structure': 'Hostel Structure',
  '/dashboard/availability': 'Bed Availability Grid',
  '/dashboard/allocations': 'Bed Allocations & Check-In/Out',
  '/dashboard/fees': 'Fee Management & Receipts',
  '/dashboard/leave': 'Leave Requests',
  '/dashboard/complaints': 'Complaints & Grievances',
  '/dashboard/maintenance': 'Maintenance Requests',
  '/dashboard/visitors': 'Visitor Records',
  '/dashboard/search': 'Global Search',
  '/dashboard/reports': 'Reports & Analytics',
  '/dashboard/audit': 'System Audit Trail',
  '/dashboard/users': 'User Accounts & Credentials',
  '/dashboard/settings': 'Profile & Settings',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Sync initial theme from DOM
    if (document.documentElement.classList.contains('light')) {
      setTheme('light');
    } else {
      setTheme('dark');
    }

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

    loadNotifications();
  }, [router, pathname]);

  // Periodic live notification sync every 30s
  useEffect(() => {
    const id = setInterval(() => {
      loadNotifications();
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // Ctrl+K / Cmd+K Command Palette Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowProfileMenu(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('hms_theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  };

  const loadNotifications = () => {
    fetch('/api/notifications')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      })
      .catch(() => {});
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
      if (next) {
        loadNotifications();
      }
      return next;
    });
    setShowProfileMenu(false);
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
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/dashboard/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#FF003C] border-t-transparent rounded-full animate-spin mx-auto mb-3 shadow-lg shadow-[#FF003C]/20" />
          <p className="text-sm font-medium text-[#E2E8F0]">Initializing Hostel MS Command Center...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const navItems = [
    {
      label: 'Command Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
      group: 'CORE',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
    {
      label: 'Choose Block & Room',
      href: '/dashboard/choose-block',
      icon: Building2,
      group: 'HOUSING',
      roles: ['RESIDENT'],
    },
    {
      label: 'Block Mates',
      href: '/dashboard/block-mates',
      icon: Users,
      group: 'HOUSING',
      roles: ['RESIDENT'],
    },
    {
      label: 'Residents',
      href: '/dashboard/residents',
      icon: Users,
      group: 'HOUSING',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Buildings & Blocks',
      href: '/dashboard/structure',
      icon: Building2,
      group: 'HOUSING',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Bed Availability',
      href: '/dashboard/availability',
      icon: Grid3X3,
      group: 'HOUSING',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Bed Allocations',
      href: '/dashboard/allocations',
      icon: CheckSquare,
      group: 'HOUSING',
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
      group: 'ADMIN',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Reports & CSV',
      href: '/dashboard/reports',
      icon: FileBarChart,
      group: 'ADMIN',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Global Search',
      href: '/dashboard/search',
      icon: Search,
      group: 'ADMIN',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Audit Trail',
      href: '/dashboard/audit',
      icon: History,
      group: 'ADMIN',
      roles: ['ADMIN', 'WARDEN'],
    },
    {
      label: 'Settings',
      href: '/dashboard/settings',
      icon: Settings,
      group: 'ADMIN',
      roles: ['ADMIN', 'WARDEN', 'RESIDENT'],
    },
  ];

  const allowedNavItems = navItems.filter((item) => item.roles.includes(user.role));
  const navGroups = [
    { key: 'HOUSING', title: 'Accommodation' },
    { key: 'SERVICES', title: 'Campus Services' },
    { key: 'ADMIN', title: user.role === 'RESIDENT' ? 'Account' : 'System & Reports' },
  ];

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const isStaff = user.role === 'ADMIN' || user.role === 'WARDEN';
  const isRouteAllowed =
    isStaff ||
    allowedNavItems.some((item) =>
      item.href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname === item.href || pathname.startsWith(item.href + '/')
    );

  // Page Title & Breadcrumb
  const currentTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith('/dashboard/residents/') ? 'Resident Dossier' : 'Hostel Portal');

  const roleBadgeClass =
    user.role === 'ADMIN'
      ? 'bg-[#FF003C]/20 text-rose-300 border-[#FF003C]/45'
      : user.role === 'WARDEN'
      ? 'bg-slate-200/15 text-slate-200 border-slate-200/35'
      : 'bg-zinc-800/80 text-slate-200 border-slate-400/35';

  const filteredCommands = allowedNavItems.filter((item) =>
    item.label.toLowerCase().includes(commandQuery.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col md:flex-row">
      {/* Mobile Drawer Tap-to-Close Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/75 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 bg-[#0A0A0C] text-[#E2E8F0] px-4 py-3 flex items-center justify-between border-b border-white/10 shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF003C] to-zinc-800 border border-[#E2E8F0]/25 flex items-center justify-center shadow-[0_0_16px_-2px_rgba(255,0,60,0.45)]">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white">
            Hostel <span className="text-[#FF003C]">MS Pro</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-1.5 text-slate-300 hover:text-[#FF003C] rounded-lg"
            title="Toggle Dark/Light Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-slate-200" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleOpenNotifications}
            aria-label="Notifications"
            className="relative p-1.5 text-slate-300 hover:text-white"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-[#FF003C] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-300 hover:text-white"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Sidebar (Desktop + Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0A0A0C] text-[#E2E8F0] border-r border-white/10 transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:inset-auto md:flex md:flex-col ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 bg-[#060608] flex items-center gap-3 border-b border-white/10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF003C] via-rose-700 to-zinc-900 border border-[#E2E8F0]/25 flex items-center justify-center shadow-lg shadow-[#FF003C]/30">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-tight text-white leading-none flex items-center gap-1.5">
              Hostel <span className="text-[#E2E8F0]">MS</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#FF003C] text-white font-bold shadow-[0_0_12px_rgba(255,0,60,0.6)]">
                PRO
              </span>
            </h1>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-1 block">
              {user.role} Portal
            </span>
          </div>
        </div>

        {/* User Card in Sidebar */}
        <div className="px-4 py-3.5 border-b border-white/10 bg-[#101014]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FF003C] to-[#E2E8F0] p-0.5 flex-shrink-0">
              <div className="w-full h-full rounded-full bg-[#0A0A0C] flex items-center justify-center text-[#E2E8F0] font-bold text-sm">
                {user.name.charAt(0)}
              </div>
            </div>
            <div className="overflow-hidden flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <span className={`inline-block mt-0.5 px-1.5 py-0.2 border text-[9px] font-bold rounded ${roleBadgeClass}`}>
                {user.role}
              </span>
            </div>
          </div>
        </div>

        {/* Categorized Modern Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
          {/* Pinned Overview Link */}
          {allowedNavItems
            .filter((i) => i.group === 'CORE')
            .map((item) => {
              const Icon = item.icon;
              const isActive = pathname === '/dashboard';
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FF003C]/25 via-[#FF003C]/10 to-transparent text-white border border-[#FF003C]/50 shadow-[0_0_20px_-6px_rgba(255,0,60,0.55)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF003C] shadow-[0_0_8px_#FF003C]" />}
                </Link>
              );
            })}

          {/* Grouped Collapsible Sections */}
          {navGroups.map((group) => {
            const groupItems = allowedNavItems.filter((i) => i.group === group.key);
            if (groupItems.length === 0) return null;
            const hasActiveChild = groupItems.some(
              (item) => pathname === item.href || pathname.startsWith(item.href + '/')
            );
            const isCollapsed = Boolean(collapsedGroups[group.key]) && !hasActiveChild;

            return (
              <div key={group.key} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-[#E2E8F0] transition"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}
                  />
                </button>

                {!isCollapsed && (
                  <div className="space-y-0.5">
                    {groupItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                            isActive
                              ? 'bg-gradient-to-r from-[#FF003C]/22 via-[#FF003C]/8 to-transparent text-white border border-[#FF003C]/45'
                              : 'text-slate-400 hover:bg-white/5 hover:text-[#E2E8F0] border border-transparent'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                          <span className="flex-1 truncate">{item.label}</span>
                          {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#FF003C]" />}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer Logout */}
        <div className="p-3 border-t border-white/10 bg-[#060608]">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-[#FF003C]/15 hover:text-white border border-transparent hover:border-[#FF003C]/40 transition"
          >
            <LogOut className="w-4 h-4 text-[#FF003C]" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden overflow-y-auto">
        {/* Top Header Navigation (Desktop) */}
        <header className="hidden md:flex h-16 bg-white/95 dark:bg-[#0A0A0C]/90 backdrop-blur-xl border-b border-slate-200 px-5 lg:px-8 items-center justify-between gap-4 sticky top-0 z-30 shadow-sm">
          {/* Left: Page Title & Breadcrumb Navigation */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium whitespace-nowrap">
              <Link href="/dashboard" className="hover:text-[#FF003C] transition flex-shrink-0">
                Hostel MS
              </Link>
              <ChevronRight className="w-3 h-3 text-slate-500 flex-shrink-0" />
              <span className="text-[#FF003C] font-semibold truncate">{currentTitle}</span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">{currentTitle}</p>
          </div>

          {/* Center: Global Search + Command Palette Trigger (Admin & Warden Only) */}
          {isStaff && (
            <div className="flex items-center gap-2 flex-shrink-0">
              <form onSubmit={handleSearchSubmit} className="relative hidden lg:block w-56 xl:w-72">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#FF003C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search residents, rooms, beds..."
                  className="w-full pl-9 pr-14 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/40 focus:border-[#FF003C] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-200/70 dark:bg-zinc-900 text-slate-500 dark:text-slate-300 rounded border border-slate-300 dark:border-white/15 hover:text-[#FF003C] flex items-center gap-0.5"
                  title="Open Quick Command Launcher (Ctrl+K)"
                >
                  <Command className="w-2.5 h-2.5" />K
                </button>
              </form>
              <button
                type="button"
                onClick={() => setShowCommandPalette(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FF003C]/40 text-[#FF003C] transition"
                title="Quick Search & Command Palette (Ctrl+K)"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Right Action Icons & Profile Menu */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Theme Switcher */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-cyan-500/40 text-slate-600 transition"
              title={theme === 'dark' ? 'Switch to Clean Light Mode' : 'Switch to Colorful Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={handleOpenNotifications}
                className="relative p-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#FF003C]/50 text-slate-600 transition"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4 text-[#FF003C]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF003C] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* Interactive Profile Menu */}
            <div className="relative pl-2 border-l border-slate-200">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2.5 py-1 px-2 rounded-xl hover:bg-slate-100 transition"
              >
                <div className="text-right">
                  <span className="block text-xs font-bold text-slate-900">{user.name}</span>
                  <span className="block text-[10px] font-semibold text-cyan-600 dark:text-cyan-400">{user.role}</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-violet-600 text-white flex items-center justify-center text-xs font-bold shadow">
                  {user.name.charAt(0)}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden py-1.5 text-xs">
                  <div className="px-4 py-2.5 border-b border-slate-200">
                    <p className="font-bold text-slate-900 truncate">{user.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">@{user.username}</p>
                  </div>
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium"
                  >
                    <Settings className="w-3.5 h-3.5 text-cyan-500" />
                    <span>Profile & Security Settings</span>
                  </Link>
                  <button
                    onClick={() => {
                      toggleTheme();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium text-left"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Colorful'}</span>
                  </button>
                  <div className="my-1 border-t border-slate-200" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 p-4 md:p-7 max-w-7xl w-full mx-auto">
          {isRouteAllowed ? (
            children
          ) : (
            <div className="max-w-md mx-auto mt-16 p-8 rounded-2xl bg-white border border-rose-300 text-center space-y-4 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Shield className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Staff Access Only</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                This module is restricted exclusively to <strong>Hostel Administrators</strong> and <strong>Wardens</strong>. Students only have access to their personal portal.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl"
              >
                <span>Return to My Dashboard</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </main>
      </div>

      {/* Unified Responsive Notification Panel (Desktop + Tablet + Mobile) */}
      {showNotifications && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/20"
            onClick={() => setShowNotifications(false)}
          />
          <div className="fixed right-3 top-14 sm:right-6 md:top-16 w-[calc(100vw-1.5rem)] max-w-sm bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#FF003C]" />
                <span className="font-bold text-xs text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FF003C] text-white text-[10px] font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#FF003C] hover:underline font-semibold"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  All caught up! No notifications right now.
                </div>
              ) : (
                notifications.slice(0, 15).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left p-3.5 text-xs transition hover:bg-slate-50 block ${
                      n.isRead ? 'opacity-80' : 'bg-rose-50/50 border-l-2 border-l-[#FF003C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{n.title}</p>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#FF003C] flex-shrink-0" />}
                    </div>
                    <p className="text-slate-600 text-[11px] mt-0.5 leading-relaxed">{n.message}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Quick Command Palette Modal (Ctrl+K) */}
      {showCommandPalette && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
          onClick={() => setShowCommandPalette(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0A0A0C] border border-[#E2E8F0]/25 shadow-[0_25px_70px_-15px_rgba(255,0,60,0.35)] overflow-hidden text-[#E2E8F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-white/10 flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#FF003C]" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (isStaff && e.key === 'Enter' && commandQuery.trim() && filteredCommands.length === 0) {
                    setShowCommandPalette(false);
                    router.push(`/dashboard/search?q=${encodeURIComponent(commandQuery.trim())}`);
                  } else if (e.key === 'Enter' && filteredCommands.length > 0) {
                    setShowCommandPalette(false);
                    router.push(filteredCommands[0].href);
                  }
                }}
                placeholder="Jump to module or press Enter to search records..."
                className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <button
                onClick={() => setShowCommandPalette(false)}
                className="px-2 py-0.5 text-[10px] font-mono bg-slate-800 text-slate-400 rounded"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filteredCommands.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setShowCommandPalette(false);
                      router.push(item.href);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-[#E2E8F0] hover:bg-[#FF003C]/15 hover:text-white transition text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-[#FF003C]" />
                      <span>{item.label}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                );
              })}
              {isStaff && commandQuery.trim() && (
                <button
                  onClick={() => {
                    setShowCommandPalette(false);
                    router.push(`/dashboard/search?q=${encodeURIComponent(commandQuery.trim())}`);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-[#FF003C]/10 border border-[#FF003C]/35 hover:bg-[#FF003C]/20 transition text-left mt-1"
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
