'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  MessageSquareCode, 
  FolderOpen, 
  GraduationCap, 
  Layers, 
  Calendar, 
  BarChart3, 
  Settings, 
  Bell, 
  Menu, 
  X, 
  Flame,
  Check,
  Trash2,
  BookOpen
} from 'lucide-react';
import { dbService } from '@/services/dbService';
import { AppUser, AppNotification } from '@/types';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [streak, setStreak] = useState(5); // default mock streak

  // Load user profile and notifications
  useEffect(() => {
    async function loadData() {
      try {
        const currentUser = await dbService.getCurrentUser();
        setUser(currentUser);
        const notifs = await dbService.getNotifications();
        setNotifications(notifs);
        setUnreadCount(notifs.filter(n => !n.read).length);
      } catch (err) {
        console.error("Failed to load user or notifications:", err);
      }
    }
    loadData();

    // Set up a listener for notification updates (simple polling or custom event)
    const interval = setInterval(async () => {
      const notifs = await dbService.getNotifications();
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.read).length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'AI Chat', href: '/chat', icon: MessageSquareCode },
    { name: 'PDF Library', href: '/library', icon: FolderOpen },
    { name: 'Quiz Generator', href: '/quizzes', icon: GraduationCap },
    { name: 'Flashcards', href: '/flashcards', icon: Layers },
    { name: 'Study Planner', href: '/planner', icon: Calendar },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  const handleMarkAllRead = async () => {
    await dbService.markAllNotificationsRead();
    const updated = await dbService.getNotifications();
    setNotifications(updated);
    setUnreadCount(0);
  };

  const handleMarkRead = async (id: string) => {
    await dbService.markNotificationRead(id);
    const updated = await dbService.getNotifications();
    setNotifications(updated);
    setUnreadCount(updated.filter(n => !n.read).length);
  };

  const handleDeleteNotif = async (id: string) => {
    await dbService.deleteNotification(id);
    const updated = await dbService.getNotifications();
    setNotifications(updated);
    setUnreadCount(updated.filter(n => !n.read).length);
  };

  return (
    <div className="flex min-h-screen bg-[#0F172A] text-[#F8FAFC] font-sans">
      
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none animate-float-slow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-secondary/10 blur-[120px] pointer-events-none animate-float-delayed" />

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 glass-panel border-r border-slate-800/40 z-30">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-800/40">
          <div className="p-2 rounded-lg bg-gradient-to-tr from-primary to-secondary shadow-lg shadow-primary/20">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-lg bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              StudyAssistant
            </h1>
            <span className="text-[10px] text-slate-400 tracking-wider font-semibold uppercase">GTU / University Edition</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium ${
                  isActive 
                    ? 'bg-gradient-to-r from-primary/20 to-secondary/10 border-l-4 border-primary text-[#F8FAFC] shadow-inner' 
                    : 'text-slate-400 hover:bg-slate-800/30 hover:text-[#F8FAFC]'
                }`}
              >
                <item.icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-105 ${isActive ? 'text-primary' : 'text-slate-400 group-hover:text-slate-200'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* User Footer Profile */}
        {user && (
          <div className="p-4 border-t border-slate-800/40 flex items-center gap-3 bg-slate-900/30">
            <img 
              src={user.avatar} 
              alt={user.name} 
              className="w-10 h-10 rounded-xl object-cover border border-slate-700/60 ring-2 ring-primary/20"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-[#F8FAFC]">{user.name}</p>
              <p className="text-xs truncate text-slate-400">{user.email}</p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        
        {/* Header Bar */}
        <header className="sticky top-0 bg-[#0F172A]/85 backdrop-blur-md border-b border-slate-800/30 z-20 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          {/* Mobile Menu Open Button */}
          <button 
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-slate-800/60 border border-slate-700/50 hover:bg-slate-800 text-slate-200 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Dynamic Page Title */}
          <h2 className="hidden sm:block font-heading font-semibold text-lg text-slate-100 uppercase tracking-wide">
            {navItems.find(item => item.href === pathname)?.name || 'Study Assistant'}
          </h2>

          {/* Right Header controls */}
          <div className="flex items-center gap-4 ml-auto sm:ml-0">
            {/* Streak Indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold select-none animate-pulse">
              <Flame className="w-4 h-4 fill-amber-500" />
              <span>{streak} Day Streak</span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setNotifOpen(!notifOpen)}
                className={`p-2.5 rounded-xl border transition-all duration-200 ${
                  notifOpen 
                    ? 'bg-primary/20 border-primary text-primary' 
                    : 'bg-slate-800/40 border-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0F172A] animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Panel */}
              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl glass-panel border border-slate-800 shadow-2xl z-40 overflow-hidden fade-in">
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between bg-slate-900/60">
                    <h3 className="font-heading font-semibold text-sm text-slate-100">Notifications</h3>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold text-primary hover:text-purple-400 transition-colors"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/40">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 text-sm">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          className={`p-4 transition-colors flex items-start justify-between gap-3 group ${n.read ? 'bg-transparent' : 'bg-primary/5'}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
                              <p className={`text-xs font-semibold ${n.read ? 'text-slate-300' : 'text-[#F8FAFC]'}`}>{n.title}</p>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">{n.message}</p>
                            <span className="text-[9px] text-slate-500 mt-2 block">
                              {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!n.read && (
                              <button 
                                onClick={() => handleMarkRead(n.id)}
                                className="p-1 rounded bg-slate-800/50 text-slate-400 hover:text-emerald-400 transition-colors"
                                title="Mark read"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleDeleteNotif(n.id)}
                              className="p-1 rounded bg-slate-800/50 text-slate-400 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile User Avatar */}
            {user && (
              <img 
                src={user.avatar} 
                alt={user.name} 
                className="lg:hidden w-8 h-8 rounded-lg object-cover border border-slate-700"
              />
            )}
          </div>
        </header>

        {/* Content Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>

      {/* Sidebar - Mobile Drawer backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Mobile Drawer */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800/80 z-50 lg:hidden transform transition-transform duration-300 ease-in-out ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex items-center justify-between px-6 py-6 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-primary to-secondary shadow-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="font-heading font-bold text-lg text-white">StudyAssistant</span>
          </div>
          
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-4 py-6 space-y-1.5 overflow-y-auto h-[calc(100vh-170px)]">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                  isActive 
                    ? 'bg-primary/20 border-l-4 border-primary text-white shadow-inner' 
                    : 'text-slate-400 hover:bg-slate-800/30 hover:text-white'
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800/40 flex items-center gap-3 bg-slate-900/60">
            <img 
              src={user.avatar} 
              alt={user.name} 
              className="w-10 h-10 rounded-xl object-cover border border-slate-700/60"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-[#F8FAFC]">{user.name}</p>
              <p className="text-xs truncate text-slate-400">{user.email}</p>
            </div>
          </div>
        )}
      </aside>

    </div>
  );
}
