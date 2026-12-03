import {
  Bot,
  Briefcase,
  Compass,
  FolderKanban,
  LayoutDashboard,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import type { NavSection, WorkspaceMode } from '../types/career';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile: () => void;
  workspaceMode: WorkspaceMode;
  onSwitchMode: (mode: WorkspaceMode) => void;
  studentName: string;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Careers', icon: Compass },
  { id: 'roadmap', label: 'My Roadmap', icon: Map },
  { id: 'skills', label: 'Skill Intelligence', icon: Target },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'agent', label: 'AI Career Agent', icon: Bot },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenMobile,
  workspaceMode,
  onSwitchMode,
  studentName,
}: SidebarProps) {
  const navContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#EAE8E1]">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-[#EAE8E1]">
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#181818] text-[#D9B83F]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold tracking-tight text-[#222222] whitespace-nowrap">
                  CareerOS
                </span>
              </div>
            </div>
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#222222] hover:bg-[#F7F6F2] focus-visible:outline-2 focus-visible:outline-[#222222]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#777777] hover:bg-[#F7F6F2] hover:text-[#222222] focus-visible:outline-2 focus-visible:outline-[#222222]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {(!collapsed || isMobile) && (
          <div className="px-3 pt-4 pb-2">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F7F6F2] p-1 border border-[#EAE8E1]">
              <button
                type="button"
                onClick={() => onSwitchMode('demo')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  workspaceMode === 'demo'
                    ? 'bg-white text-[#222222] shadow-xs'
                    : 'text-[#777777] hover:text-[#222222]'
                }`}
              >
                Demo: Arjun
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('personal')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  workspaceMode === 'personal'
                    ? 'bg-white text-[#222222] shadow-xs'
                    : 'text-[#777777] hover:text-[#222222]'
                }`}
              >
                Personal
              </button>
            </div>
          </div>
        )}

        <nav aria-label="Primary navigation" className="px-2.5 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  if (isMobile) onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#222222] ${
                  isActive
                    ? 'bg-[#F5EDCC] text-[#222222]'
                    : 'text-[#555555] hover:bg-[#F7F6F2] hover:text-[#222222]'
                } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#222222]' : 'text-[#777777]'
                  }`}
                  aria-hidden="true"
                />
                {(!collapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {(!collapsed || isMobile) && (
        <div className="p-4 border-t border-[#EAE8E1] text-xs text-[#777777]">
          <p className="font-medium text-[#222222] truncate">
            {studentName || 'New Student'}
          </p>
          <p className="mt-0.5 truncate">
            {workspaceMode === 'demo'
              ? 'Demo workspace · Local storage'
              : 'Personal workspace · Local storage'}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile compact header bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-[#EAE8E1] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#EAE8E1] text-[#222222] hover:bg-[#F7F6F2]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="font-display text-base font-bold text-[#222222] whitespace-nowrap">
            CareerOS
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSwitchMode(workspaceMode === 'demo' ? 'personal' : 'demo')}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#EAE8E1] bg-[#F7F6F2] text-[#222222] whitespace-nowrap"
        >
          {workspaceMode === 'demo' ? 'Demo: Arjun' : 'Personal'}
        </button>
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/30"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full">
            {navContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {navContent(false)}
      </aside>
    </>
  );
}
