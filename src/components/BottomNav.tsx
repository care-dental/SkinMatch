import { Clock, Home, ScanFace, ScanLine } from 'lucide-react';
import type { TabId } from '../lib/types';

interface BottomNavProps {
  activeTab: TabId;
  historyCount: number;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan-skin', label: 'Scan Skin', icon: ScanFace },
  { id: 'scan-product', label: 'Scan Product', icon: ScanLine },
  { id: 'history', label: 'History', icon: Clock },
];

export function BottomNav({ activeTab, historyCount, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/92 backdrop-blur-md border-t border-slate-200/80 pb-safe"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-4 items-center h-16 px-2 sm:px-6">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative mx-auto flex h-full w-full max-w-[140px] min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isActive
                  ? 'text-emerald-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className="h-[21px] w-[21px]"
                  strokeWidth={isActive ? 2.3 : 1.85}
                  aria-hidden="true"
                />
                {id === 'history' && historyCount > 0 && (
                  <span
                    className={`absolute -right-2.5 -top-1.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-semibold font-mono tabular-nums flex items-center justify-center leading-none ${
                      isActive
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {historyCount > 99 ? '99+' : historyCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
