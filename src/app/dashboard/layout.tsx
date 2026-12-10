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
  const [openNavGroup, setOpenNavGroup] = useState<string | null>(null);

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
  }, [router]);

  // Auto-close dropdowns and refresh notifications on route change
  useEffect(() => {
    setOpenNavGroup(null);
    setMobileMenuOpen(false);
    loadNotifications();
  }, [pathname]);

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
        setOpenNavGroup(null);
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
    { key: 'ADMIN', title: user.role === 'RESIDENT' ? 'Account & Help' : 'Administration' },
  ];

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
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col">
      {/* Click-outside backdrop for traditional top dropdowns */}
      {(openNavGroup || showProfileMenu) && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setOpenNavGroup(null);
            setShowProfileMenu(false);
          }}
        />
      )}

      {/* Traditional Top Horizontal Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0A0A0C]/95 backdrop-blur-xl text-[#E2E8F0] border-b border-white/12 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Traditional Brand Identity */}
          <div className="flex items-center gap-6 min-w-0">
            <Link href="/dashboard" className="flex items-center gap-2.5 flex-shrink-0">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FF003C] to-zinc-900 border border-[#E2E8F0]/25 flex items-center justify-center shadow-[0_0_14px_-2px_rgba(255,0,60,0.45)]">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-white flex items-center gap-1.5">
                  Hostel <span className="text-[#E2E8F0]">MS</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#FF003C] text-white font-bold">
                    PRO
                  </span>
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block leading-none mt-0.5">
                  {user.role} Portal
                </span>
              </div>
            </Link>

            {/* Traditional Horizontal Menu Links (Desktop lg+) */}
            <nav className="hidden lg:flex items-center gap-1">
              <Link
                href="/dashboard"
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  pathname === '/dashboard'
                    ? 'bg-[#FF003C] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>

              {navGroups.map((group) => {
                const groupItems = allowedNavItems.filter((i) => i.group === group.key);
                if (groupItems.length === 0) return null;
                const hasActiveChild = groupItems.some(
                  (item) => pathname === item.href || pathname.startsWith(item.href + '/')
                );
                const isOpen = openNavGroup === group.key;

                return (
                  <div key={group.key} className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenNavGroup(isOpen ? null : group.key);
                        setShowProfileMenu(false);
                        setShowNotifications(false);
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
                        hasActiveChild || isOpen
                          ? 'bg-white/12 text-white border border-[#FF003C]/50'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white border border-transparent'
                      }`}
                    >
                      <span>{group.title}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isOpen && (
                      <div className="absolute left-0 mt-2 w-60 rounded-xl bg-[#111116] border border-[#E2E8F0]/20 shadow-2xl z-40 py-1.5 overflow-hidden">
                        <div className="px-3.5 py-1.5 border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {group.title}
                        </div>
                        {groupItems.map((item) => {
                          const Icon = item.icon;
                          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setOpenNavGroup(null)}
                              className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition ${
                                isActive
                                  ? 'bg-[#FF003C]/20 text-white font-bold border-l-2 border-l-[#FF003C]'
                                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
                              }`}
                            >
                              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right: Search, Theme, Notifications Bell, User Menu & Mobile Menu Toggle */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isStaff && (
              <>
                <form onSubmit={handleSearchSubmit} className="relative hidden xl:block w-52">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#FF003C]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search records..."
                    className="w-full pl-8 pr-12 py-1.5 text-xs bg-white/5 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#FF003C]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCommandPalette(true)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono bg-white/10 text-slate-300 rounded hover:text-white flex items-center gap-0.5"
                    title="Quick Launcher (Ctrl+K)"
                  >
                    <Command className="w-2.5 h-2.5" />K
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  className="xl:hidden p-2 rounded-lg border border-white/15 bg-white/5 hover:border-[#FF003C]/50 text-slate-200 transition"
                  title="Quick Search (Ctrl+K)"
                  aria-label="Quick Search"
                >
                  <Search className="w-4 h-4 text-[#FF003C]" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-white/15 bg-white/5 hover:border-[#FF003C]/50 text-slate-200 transition"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleOpenNotifications}
              aria-label="Notifications"
              title="Notifications"
              className="relative p-2 rounded-lg border border-white/15 bg-white/5 hover:border-[#FF003C]/50 text-slate-200 transition"
            >
              <Bell className="w-4 h-4 text-[#FF003C]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF003C] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative pl-1 sm:pl-2 border-l border-white/15 hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                  setOpenNavGroup(null);
                }}
                className="flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-white/10 transition"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF003C] to-zinc-700 text-white flex items-center justify-center text-xs font-bold">
                  {user.name.charAt(0)}
                </div>
                <div className="text-left hidden md:block">
                  <span className="block text-xs font-bold text-white leading-tight">{user.name}</span>
                  <span className="block text-[10px] font-semibold text-[#FF003C] leading-tight">{user.role}</span>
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
                    <Settings className="w-3.5 h-3.5 text-[#FF003C]" />
                    <span>Profile &amp; Security Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 font-medium text-left"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                  </button>
                  <div className="my-1 border-t border-slate-200" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 font-semibold text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile/Tablet Dropdown Toggle (< lg) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:text-white"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Classic Slide-Down Mobile/Tablet Menu Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0E0E13] border-t border-white/10 max-h-[80vh] overflow-y-auto px-4 py-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <p className="text-xs font-bold text-white">{user.name}</p>
                <span className={`inline-block mt-0.5 px-1.5 py-0.5 border text-[9px] font-bold rounded ${roleBadgeClass}`}>
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF003C]/15 text-rose-300 border border-[#FF003C]/40 text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold ${
                pathname === '/dashboard' ? 'bg-[#FF003C] text-white' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Home Overview</span>
            </Link>

            {navGroups.map((group) => {
              const groupItems = allowedNavItems.filter((i) => i.group === group.key);
              if (groupItems.length === 0) return null;
              return (
                <div key={group.key} className="space-y-1">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {groupItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${
                            isActive
                              ? 'bg-[#FF003C]/20 text-white border border-[#FF003C]/45'
                              : 'text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </header>

      {/* Traditional Sub-Header Breadcrumb Strip */}
      <div className="border-b border-slate-200 bg-white/80 dark:bg-[#0D0D11]/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium min-w-0">
            <Link href="/dashboard" className="hover:text-[#FF003C] transition flex-shrink-0">
              Hostel MS
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="text-[#FF003C] font-bold truncate">{currentTitle}</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
            Signed in as <strong className="text-slate-800">{user.name}</strong>
          </span>
        </div>
      </div>

      {/* Main Content Area (Full Width Centered Container) */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full">
        {/* Main Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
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
