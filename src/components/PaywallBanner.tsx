import { ChevronRight } from 'lucide-react';
import { PaywallAlert } from '../types/radar';

interface PaywallBannerProps {
  alerts: PaywallAlert[];
  activeIndex: number;
  onNext: () => void;
  onSelectTarget: (toolName: string) => void;
}

export function PaywallBanner({
  alerts,
  activeIndex,
  onNext,
  onSelectTarget,
}: PaywallBannerProps) {
  if (alerts.length === 0) return null;

  const current = alerts[activeIndex % alerts.length];

  return (
    <div
      role="region"
      aria-label="Paywall Alert status bar"
      className="border-b border-white/[0.06] bg-white/[0.02]"
    >
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTarget(current.targetToolName)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-xs text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
            aria-hidden="true"
          />
          <span className="truncate">{current.headline}</span>
        </button>

        {alerts.length > 1 && (
          <button
            type="button"
            onClick={onNext}
            aria-label={`Next alert (${(activeIndex % alerts.length) + 1} of ${alerts.length})`}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums transition-colors hover:bg-white/[0.06] hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
          >
            <span>
              {(activeIndex % alerts.length) + 1}/{alerts.length}
            </span>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
