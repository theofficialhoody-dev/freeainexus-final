import { Bookmark, Play, Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SavedLoadout } from '../hooks/useSavedStack';
import { RadarModel } from '../types/radar';

interface SavedLoadoutsDrawerProps {
  open: boolean;
  loadouts: SavedLoadout[];
  allModels: RadarModel[];
  onClose: () => void;
  onLoad: (loadout: SavedLoadout) => void;
  onDelete: (id: string) => void;
}

export function SavedLoadoutsDrawer({
  open,
  loadouts,
  allModels,
  onClose,
  onLoad,
  onDelete,
}: SavedLoadoutsDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved loadouts"
    >
      {/* Dimmed backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm transition-opacity duration-200"
      />

      {/* Smoked-glass slide-over drawer */}
      <aside className="saved-drawer-enter sheet-lock relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0B0F0D]/95 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[-24px_0_64px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/12 text-amber-300">
              <Bookmark className="h-4 w-4 fill-amber-300/80" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold tracking-[-0.02em] text-[#F4F7F5]">
                Saved Loadouts
              </h2>
              <p className="text-[11.5px] tabular-nums text-[#8A9892]">
                {loadouts.length}{' '}
                {loadouts.length === 1 ? 'stack saved' : 'stacks saved'} locally
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close saved loadouts drawer"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#9BA8A2] transition-colors hover:bg-white/[0.08] hover:text-[#F4F7F5] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="radar-scroll sheet-lock flex-1 overflow-y-auto px-5 py-4">
          {loadouts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-10 text-center">
              <Bookmark
                className="mx-auto h-6 w-6 text-[#64736D]"
                aria-hidden="true"
              />
              <p className="mt-3 font-display text-sm font-semibold text-[#F4F7F5]">
                No saved loadouts yet
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8A9892]">
                Tap <span className="font-medium text-[#CBD5D0]">Save Loadout</span>{' '}
                on any 3-step stack to build your personal daily $0 toolkit.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {loadouts.map((item) => {
                const names = item.toolIds
                  .map(
                    (id) =>
                      allModels.find((m) => m.id === id)?.name || id
                  )
                  .filter(Boolean);

                return (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-white/[0.08] border-t-white/[0.14] bg-[#101613]/85 p-4 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.75)]"
                  >
                    <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#F4F7F5]">
                      {item.label}
                    </h3>
                    <p className="mt-1 text-[12px] leading-snug text-[#8F9D97]">
                      {names.join(' → ')}
                    </p>

                    <div className="mt-3.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoad(item)}
                        className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 text-xs font-semibold text-[#050807] transition-all duration-200 hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Load</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete saved loadout ${item.label}`}
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-xs font-medium text-[#CBD5D0] transition-colors hover:border-rose-400/40 hover:bg-rose-500/12 hover:text-rose-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
