import { useState } from 'react';
import {
  LayoutDashboard,
  KanbanSquare,
  TableProperties,
  Calendar,
  Lightbulb,
  Settings,
  ChevronLeft,
  ChevronRight,
  Activity,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';

interface NavItem {
  id: string;
  icon: LucideIcon;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'kanban', icon: KanbanSquare, label: 'Board' },
  { id: 'planner', icon: TableProperties, label: 'Planner' },
  { id: 'calendar', icon: Calendar, label: 'Calendar' },
  { id: 'ideas', icon: Lightbulb, label: 'Ideas' },
  { id: 'setup', icon: Settings, label: 'Settings' },
];

export interface AppShellProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

/**
 * Responsive app frame from the prototype `App` (docs/prototype.html ~221-316):
 * a collapsible left sidebar on desktop and a fixed bottom tab bar on mobile.
 */
export function AppShell({ activeTab, onTabChange, children }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <div
      className="flex h-screen w-full selection:bg-brand/20 bg-brand-system"
      style={{
        fontFamily:
          '"Avenir", "Avenir Next", "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {/* SIDEBAR FOR MAC/IPAD */}
      <aside
        className={cn(
          'border-r border-[#E5E5EA] flex-col hidden md:flex shrink-0 relative bg-white transition-all duration-300 z-30',
          isSidebarOpen ? 'w-64' : 'w-20'
        )}
      >
        <button
          type="button"
          onClick={() => setIsSidebarOpen((v) => !v)}
          aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          className="absolute -right-3 top-10 bg-white border border-[#E5E5EA] text-[#8E8E93] hover:text-brand rounded-full p-1 shadow-sm z-40 transition-transform"
        >
          {isSidebarOpen ? (
            <ChevronLeft size={16} strokeWidth={2} />
          ) : (
            <ChevronRight size={16} strokeWidth={2} />
          )}
        </button>

        <div
          className={cn(
            'pt-8 pb-4',
            isSidebarOpen ? 'px-6' : 'px-0 flex flex-col items-center'
          )}
        >
          <div
            className={cn(
              'flex flex-col mb-4',
              !isSidebarOpen && 'items-center'
            )}
          >
            {isSidebarOpen ? (
              <>
                <h1 className="text-2xl font-semibold tracking-tight items-center gap-1.5 uppercase flex text-brand">
                  <div className="w-7 h-7 rounded bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center">
                    <Activity size={16} strokeWidth={2.5} />
                  </div>
                  NICSLAB
                </h1>
                <p className="text-[#8E8E93] text-[10px] font-medium tracking-[0.2em] uppercase mt-1.5 whitespace-nowrap overflow-hidden text-ellipsis">
                  Social Media Tracker
                </p>
              </>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center shadow-sm">
                <Activity size={22} strokeWidth={2} />
              </div>
            )}
          </div>
        </div>

        <nav
          className={cn(
            'flex-1 space-y-1.5 mt-2 overflow-x-hidden',
            isSidebarOpen ? 'px-4' : 'px-3'
          )}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                title={!isSidebarOpen ? item.label : undefined}
                className={cn(
                  'w-full flex items-center rounded-xl text-[14px] font-medium transition-all duration-200',
                  isSidebarOpen
                    ? 'justify-start gap-3 px-3 py-3'
                    : 'justify-center p-3',
                  isActive
                    ? 'text-brand shadow-sm bg-brand-system border border-[#E5E5EA]'
                    : 'text-[#8E8E93] hover:bg-brand-system hover:text-[#1C1C1E] border border-transparent'
                )}
              >
                <Icon
                  size={20}
                  className="shrink-0"
                  style={{ color: isActive ? '#0B4A7B' : undefined }}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {isSidebarOpen && (
                  <span className="whitespace-nowrap">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="flex-1 overflow-auto pb-24 md:pb-8 custom-scrollbar">
          {children}
        </div>
      </main>

      {/* BOTTOM TAB BAR FOR IPHONE */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#F8F8F8]/90 backdrop-blur-xl border-t border-[#C6C6C8]/50 z-50">
        <div className="flex justify-around items-center h-[54px] px-2 pt-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={cn(
                  'flex flex-col items-center justify-center w-full h-full space-y-1 font-medium',
                  !isActive && 'text-[#999999]'
                )}
                style={{ color: isActive ? '#0B4A7B' : undefined }}
              >
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? 'fill-current opacity-20' : ''}
                />
                <span className="text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AppShell;
