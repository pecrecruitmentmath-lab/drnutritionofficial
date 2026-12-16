import { useState } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import type { AppView, UserProfile } from '../types';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  unreadCount: number;
  onSignIn: () => void;
  signingIn: boolean;
}

export const LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-12-15_at_3.30.35_PM_42dde905.jpeg';

export function Navbar({
  activeView,
  onNavigate,
  userProfile,
  isAdmin,
  unreadCount,
  onSignIn,
  signingIn,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'courses', label: 'Courses' },
    { id: 'lab', label: 'Nutrition Lab' },
    { id: 'portal', label: 'My Portal' },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin' });
  }

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE7DF] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2E7D4F] rounded-lg"
        >
          <img
            src={LOGO_URL}
            alt="Dr Nutrition Academy"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg object-cover border border-[#DCE7DF]"
          />
          <span className="font-display text-xl font-semibold tracking-tight text-[#15201B]">
            Dr Nutrition
          </span>
        </button>

        {/* Zone 2: 4-5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1F5A37] border-[#2E7D4F]'
                    : 'text-[#52635A] border-transparent hover:text-[#15201B] hover:border-[#C5D8CB]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {userProfile ? (
            <button
              type="button"
              onClick={() => handleNav('portal')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2E7D4F] rounded-xl hover:bg-[#1F5A37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span className="font-mono text-xs tabular-nums bg-white text-[#1F5A37] px-1.5 py-0.5 rounded-md font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2E7D4F] rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing In...' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg border border-[#DCE7DF] text-[#15201B] hover:bg-[#F3F9F5] cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#DCE7DF] bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeView === item.id
                  ? 'bg-[#ECF6EF] text-[#1F5A37]'
                  : 'text-[#52635A] hover:bg-[#F6FAF7]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
