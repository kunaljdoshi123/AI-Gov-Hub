import {
  BookOpen,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  ListChecks,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { NavigationView } from '../types/riskFramework';

interface HeaderProps {
  activeView: NavigationView;
  onSelectView: (view: NavigationView) => void;
  onOpenLibraries: () => void;
  onLoadSample: () => void;
  onRequestReset: () => void;
  isSampleLoaded: boolean;
  /** Set true when mounted beneath a host platform shell bar (e.g. AI Governance Platform). */
  embedded?: boolean;
  /** Sticky top offset in pixels when embedded beneath a host global header. */
  topOffsetPx?: number;
}

const NAV_ITEMS: Array<{
  id: NavigationView;
  label: string;
  compactDesktopLabel: string;
  shortLabel: string;
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'home',
    label: 'Home',
    compactDesktopLabel: 'Home',
    shortLabel: 'Home',
  },
  {
    id: 'dashboard',
    label: 'Executive Dashboard',
    compactDesktopLabel: 'Executive Dashboard',
    shortLabel: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'intake',
    label: 'Stage 1: Intake Screening',
    compactDesktopLabel: 'Stage 1: Intake',
    shortLabel: 'Stage 1',
    icon: ClipboardCheck,
  },
  {
    id: 'register',
    label: 'Stage 2 : Detailed Risk Screening',
    compactDesktopLabel: 'Stage 2 : Detailed Risk Screening',
    shortLabel: 'Stage 2',
    icon: ShieldAlert,
  },
  {
    id: 'actions',
    label: 'Action Tracker',
    compactDesktopLabel: 'Action Tracker',
    shortLabel: 'Actions',
    icon: ListChecks,
  },
];

export function Header({
  activeView,
  onSelectView,
  onOpenLibraries,
  onLoadSample,
  onRequestReset,
  isSampleLoaded,
  embedded = false,
  topOffsetPx = 0,
}: HeaderProps) {
  return (
    <header
      className={`sticky ${embedded ? 'z-10' : 'z-20'} bg-white/95 backdrop-blur-sm border-b border-[#E4E7EC] no-print`}
      style={embedded ? { top: `${topOffsetPx}px` } : { top: 0 }}
    >
      <div
        className={`max-w-[1600px] mx-auto px-4 sm:px-5 2xl:px-10 ${
          embedded ? 'h-[58px]' : 'h-[72px]'
        } flex items-center justify-between gap-2 2xl:gap-4`}
      >
        {/* Left: Brand wordmark (hidden when host platform bar owns branding) */}
        {!embedded ? (
          <button
            type="button"
            onClick={() => onSelectView('home')}
            className="text-[15px] 2xl:text-[16.5px] font-bold tracking-tight text-[#16181D] hover:text-[#1B52AA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            AI Risk Advisor
          </button>
        ) : (
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06] whitespace-nowrap shrink-0">
            Risk Module
          </span>
        )}

        {/* Center: Full-height desktop tab strip */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden min-[1380px]:flex items-center h-full"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(item.id)}
                className={
                  isActive
                    ? 'h-full justify-center inline-flex items-center gap-1.5 text-[12.5px] 2xl:text-[13.5px] text-[#1B52AA] font-semibold border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 px-2.5 2xl:px-4 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B52AA]'
                    : 'h-full justify-center inline-flex items-center gap-1.5 text-[12.5px] 2xl:text-[13.5px] text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9]/90 border-b-[3px] border-transparent hover:border-[#D0D5DD] px-2.5 2xl:px-4 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B52AA]'
                }
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />}
                <span className="2xl:hidden">{item.compactDesktopLabel}</span>
                <span className="hidden 2xl:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Compact utility controls */}
        <div className="flex items-center gap-1.5 2xl:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLibraries}
            className="inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-[7px] rounded-lg bg-white border border-[#D0D5DD] text-[12px] 2xl:text-[13px] font-semibold text-[#16181D] hover:border-[#1B52AA] hover:text-[#1B52AA] hover:bg-[#F6F7F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
            <span className="hidden sm:inline">Reference Libraries</span>
            <span className="sm:hidden">Libraries</span>
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className={
              isSampleLoaded
                ? 'inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-[7px] rounded-lg bg-[#EBF2FE] border border-[#1B52AA]/35 text-[12px] 2xl:text-[13px] font-semibold text-[#1B52AA] hover:bg-[#DCE8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]'
                : 'inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-[7px] rounded-lg bg-white border border-[#D0D5DD] text-[12px] 2xl:text-[13px] font-semibold text-[#16181D] hover:border-[#1B52AA] hover:text-[#1B52AA] hover:bg-[#F6F7F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]'
            }
          >
            <Database className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
            <span className="hidden md:inline">Load Sample Use Case</span>
            <span className="md:hidden">Sample</span>
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-[7px] rounded-lg bg-[#16181D] text-white hover:bg-[#2B2F36] text-[12px] 2xl:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
            <span className="hidden sm:inline">New Assessment</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </div>

      {/* Responsive secondary horizontal tab strip (< 1380px) */}
      <nav
        aria-label="Workspace views"
        className="min-[1380px]:hidden border-t border-[#EEF0F4] bg-white overflow-x-auto"
      >
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 flex items-center h-11">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(item.id)}
                className={
                  isActive
                    ? 'h-full inline-flex items-center gap-1.5 text-[12.5px] text-[#1B52AA] font-semibold border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 px-3 whitespace-nowrap shrink-0 cursor-pointer'
                    : 'h-full inline-flex items-center gap-1.5 text-[12.5px] text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9]/90 border-b-[3px] border-transparent px-3 whitespace-nowrap shrink-0 cursor-pointer transition-colors'
                }
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />}
                <span className="hidden sm:inline">{item.compactDesktopLabel}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
