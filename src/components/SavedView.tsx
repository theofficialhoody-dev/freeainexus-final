import { Bookmark, Check, Play, Share2, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SavedLoadout } from '../hooks/useSavedStack';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';

interface SavedViewProps {
  loadouts: SavedLoadout[];
  allModels: RadarModel[];
  onLoad: (loadout: SavedLoadout) => void;
  onShare: (toolIds: string[]) => Promise<void>;
  onDelete: (id: string) => void;
  onGoToBuild: () => void;
}

export function SavedView({
  loadouts,
  allModels,
  onLoad,
  onShare,
  onDelete,
  onGoToBuild,
}: SavedViewProps) {
  const [sharedId, setSharedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleShare = async (item: SavedLoadout) => {
    triggerHaptic();
    await onShare(item.toolIds);
    setSharedId(item.id);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSharedId((curr) => (curr === item.id ? null : curr));
    }, 2000);
  };

  return (
    <section
      aria-label="Saved loadouts workspace"
      className="mx-auto flex max-w-2xl flex-col gap-6 pt-2"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.028em] text-[#F4F7F5] sm:text-[32px]">
            Saved Loadouts
          </h1>
          <p className="mt-1 text-[13px] tabular-nums text-[#8FA199]">
            {loadouts.length}{' '}
            {loadouts.length === 1 ? 'stack saved' : 'stacks saved'} locally on
            this device
          </p>
        </div>

        <span
          aria-hidden="true"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300"
        >
          <Bookmark className="h-5 w-5 fill-amber-300/70" />
        </span>
      </div>

      {loadouts.length === 0 ? (
        <div className="squircle-card squircle-2xl flex flex-col items-center gap-4 border border-white/[0.08] bg-[#111614] px-6 py-14 text-center">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F0E] text-[#6E7D77]"
          >
            <Bookmark className="h-5 w-5" />
          </span>
          <div className="max-w-sm space-y-1.5">
            <h2 className="font-display text-[17px] font-semibold text-[#F4F7F5]">
              No saved stacks yet
            </h2>
            <p className="pretty-copy text-[13px] leading-relaxed text-[#8FA199]">
              Tap <span className="font-medium text-[#E5E7EB]">Save Loadout</span>{' '}
              on any 3-step stack in Build to keep your favorite $0 workflows one
              tap away.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onGoToBuild();
            }}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#10B981] px-5 text-[13px] font-semibold text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all hover:bg-emerald-400 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
          >
            Go to Build
          </button>
        </div>
      ) : (
        <ul className="space-y-3.5">
          {loadouts.map((item) => {
            const names = item.toolIds
              .map((id) => allModels.find((m) => m.id === id)?.name || id)
              .filter(Boolean);
            const isSharedNow = sharedId === item.id;

            return (
              <li
                key={item.id}
                className="squircle-card squircle-2xl border border-white/[0.08] bg-[#111614] p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#F4F7F5]">
                    {item.label}
                  </h2>
                  <p className="pretty-copy mt-1 text-[12.5px] leading-snug text-[#8FA199]">
                    {names.join(' → ')}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-[1fr_auto_auto] items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onLoad(item);
                    }}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[12.5px] font-semibold text-[#050807] transition-all hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Load</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShare(item)}
                    aria-label={`Share ${item.label}`}
                    className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isSharedNow
                        ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-200'
                        : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/35 hover:text-white'
                    }`}
                  >
                    {isSharedNow ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-emerald-300"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onDelete(item.id);
                    }}
                    aria-label={`Delete saved loadout ${item.label}`}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] transition-colors hover:border-rose-400/40 hover:bg-rose-500/12 hover:text-rose-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
