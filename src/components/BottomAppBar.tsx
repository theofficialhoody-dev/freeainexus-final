import { Bookmark, LayoutGrid, ShieldAlert, Sparkles } from 'lucide-react';
import { triggerHaptic } from '../utils/motion';

export type AppTabId = 'build' | 'rescue' | 'index' | 'saved';

interface BottomAppBarProps {
  activeTab: AppTabId;
  verifiedCount: number;
  savedCount: number;
  onSelectTab: (tab: AppTabId) => void;
}

export function BottomAppBar({
  activeTab,
  verifiedCount,
  savedCount,
  onSelectTab,
}: BottomAppBarProps) {
  const tabs: {
    id: AppTabId;
    label: string;
    icon: typeof Sparkles;
    ariaLabel: string;
    isHighlight?: boolean;
  }[] = [
    {
      id: 'build',
      label: 'Build',
      icon: Sparkles,
      ariaLabel: 'Build a free AI loadout',
    },
    {
      id: 'rescue',
      label: 'Rescue',
      icon: ShieldAlert,
      ariaLabel: 'Hit a rate limit? Find instant free backups',
    },
    {
      id: 'index',
      label: `Index (${verifiedCount})`,
      icon: LayoutGrid,
      ariaLabel: `Browse all ${verifiedCount} verified free AI tools`,
    },
    {
      id: 'saved',
      label: `Saved (${savedCount})`,
      icon: Bookmark,
      ariaLabel: `Open saved loadouts (${savedCount} saved)`,
      isHighlight: savedCount > 0,
    },
  ];

  return (
    <nav
      aria-label="App navigation"
      className="sheet-lock fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-[#090D0C]/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.85)]"
    >
      <div className="mx-auto grid h-[60px] max-w-2xl grid-cols-4 items-center px-1.5 sm:px-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                triggerHaptic();
                onSelectTab(tab.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              aria-label={tab.ariaLabel}
              className={`group relative flex h-[48px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                isActive
                  ? 'liquid-emerald-glass border border-emerald-400/35 text-emerald-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                  : 'border border-transparent text-[#8B9A94] hover:bg-white/[0.04] hover:text-[#F4F7F5]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className={`h-[18px] w-[18px] transition-colors ${
                    isActive
                      ? 'text-emerald-300'
                      : tab.isHighlight
                        ? 'fill-amber-300/80 text-amber-300'
                        : 'text-[#8B9A94] group-hover:text-[#CBD5D0]'
                  }`}
                  aria-hidden="true"
                />
                {tab.id === 'saved' && savedCount > 0 && !isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]"
                  />
                )}
              </span>
              <span
                className={`optical-trim text-[10.5px] font-medium whitespace-nowrap tabular-nums tracking-[-0.01em] ${
                  isActive
                    ? 'text-emerald-100'
                    : tab.isHighlight
                      ? 'text-amber-200'
                      : 'text-[#8B9A94] group-hover:text-[#E5E7EB]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
