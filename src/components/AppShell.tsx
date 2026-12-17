import { LogOut } from 'lucide-react';
import React from 'react';
import type { User } from '../types';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAControls';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  group?: string;
}

interface AppShellProps {
  user: User;
  navItems: NavItem[];
  mobileNavItems?: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  pageTitle: string;
  headerAction?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  user,
  navItems,
  mobileNavItems,
  activeTab,
  onSelectTab,
  pageTitle,
  headerAction,
  onLogout,
  children,
}) => {
  const bottomItems = mobileNavItems || navItems.slice(0, 5);

  const groupedNav = navItems.reduce<Array<{ group: string | null; items: NavItem[] }>>(
    (acc, item) => {
      const grp = item.group || null;
      const last = acc[acc.length - 1];
      if (!last || last.group !== grp) {
        acc.push({ group: grp, items: [item] });
      } else {
        last.items.push(item);
      }
      return acc;
    },
    []
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Desktop Navy Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#0B1F3A] text-white z-30">
        <div className="px-5 h-16 flex items-center border-b border-white/10">
          <BrandMark inverted compact />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Main Navigation">
          {groupedNav.map((section, idx) => (
            <div key={section.group || idx} className="space-y-1">
              {section.group && (
                <div className="px-3.5 pb-1 text-[11px] font-semibold text-sky-300/80 tracking-wide">
                  {section.group}
                </div>
              )}
              {section.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#0B1F3A] font-semibold'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex justify-start">
            <PWAInstallButton variant="dark" />
          </div>
          <div className="pt-1 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
              <p className="text-xs text-slate-300 truncate capitalize">
                {user.role} · {user.identifier}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar (Desktop + Compact Mobile Header <= 54px) */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden">
              <BrandMark compact />
            </div>
            <h1 className="hidden md:block font-display text-lg font-bold text-[#0B1F3A] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <PWAInstallButton />
            </div>
            {headerAction}
          </div>
        </header>

        {/* Scrollable Content Viewport (with bottom padding on mobile for tab bar) */}
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          <div className="md:hidden mb-4">
            <h1 className="font-display text-xl font-bold text-[#0B1F3A]">{pageTitle}</h1>
          </div>
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div
          className="grid items-center h-16"
          style={{ gridTemplateColumns: `repeat(${bottomItems.length}, minmax(0, 1fr))` }}
        >
          {bottomItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#0B1F3A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={active ? 'text-[#0B1F3A]' : 'text-slate-500'}>{item.icon}</span>
                <span
                  className={`text-[11px] mt-1 leading-none truncate max-w-full ${
                    active ? 'font-bold text-[#0B1F3A]' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
