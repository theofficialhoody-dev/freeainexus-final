import { useEffect, useRef, useState } from 'react';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

interface ScanCycleState {
  progressPct: number;
  label: string;
  hasCountdown: boolean;
}

function getScanCycleTelemetry(
  lastChecked: string,
  nowMs: number
): ScanCycleState {
  const anchorMs = Date.parse(lastChecked);
  if (Number.isNaN(anchorMs) || nowMs < anchorMs) {
    return {
      progressPct: 0,
      label: '6H CYCLE',
      hasCountdown: false,
    };
  }

  const elapsedInCycle = (nowMs - anchorMs) % SIX_HOURS_MS;
  const remainingMs = SIX_HOURS_MS - elapsedInCycle;
  const progressPct = Math.min(
    100,
    Math.max(0, (elapsedInCycle / SIX_HOURS_MS) * 100)
  );
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const label = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  return {
    progressPct,
    label,
    hasCountdown: true,
  };
}

interface LiveTelemetryBarProps {
  verifiedCount: number;
  visits: number | null | undefined;
  launches: number | null | undefined;
  lastChecked: string;
}

export function LiveTelemetryBar({
  verifiedCount,
  visits,
  launches,
  lastChecked,
}: LiveTelemetryBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [popoverOpen, setPopoverOpen] = useState(false);
  const triggerWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        triggerWrapRef.current &&
        !triggerWrapRef.current.contains(e.target as Node)
      ) {
        setPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  const scan = getScanCycleTelemetry(lastChecked, nowMs);

  return (
    <section
      aria-label="Live freeainexus utilization telemetry"
      className="relative z-30 px-4 pb-2 sm:px-6"
    >
      <div className="relative mx-auto max-w-6xl rounded-xl border border-white/10 bg-[#0B0D11]/30 px-5 py-3.5 backdrop-blur-xl">
        {/* Top-edge 1.5px emerald scan cycle progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden rounded-t-xl bg-white/[0.06]"
        >
          <div
            className="h-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.65)] transition-[width] duration-700 ease-out"
            style={{ width: `${scan.progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tabular-nums tracking-wider text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-2">
              <span className="font-semibold text-white">
                {verifiedCount.toLocaleString()}
              </span>
              <span>VERIFIED TOOLS</span>
            </span>

            <span
              aria-hidden="true"
              className="hidden h-3.5 w-px bg-white/[0.1] sm:inline-block"
            />

            <span className="inline-flex items-center gap-2">
              <span className="font-semibold text-white">
                {visits && visits > 0 ? visits.toLocaleString() : '140+'}
              </span>
              <span>BUILDERS ROUTED</span>
            </span>

            {launches && launches > 0 ? (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-3.5 w-px bg-white/[0.1] sm:inline-block"
                />

                <span className="inline-flex items-center gap-2">
                  <span className="font-semibold text-white">
                    {launches.toLocaleString()}
                  </span>
                  <span>PROMPTS LAUNCHED</span>
                </span>
              </>
            ) : null}

            <span
              aria-hidden="true"
              className="hidden h-3.5 w-px bg-white/[0.1] sm:inline-block"
            />

            <span className="inline-flex items-center gap-2">
              {scan.hasCountdown ? (
                <>
                  <span>NEXT SCAN</span>
                  <span className="font-semibold text-white">{scan.label}</span>
                </>
              ) : (
                <span className="font-semibold text-white">{scan.label}</span>
              )}
            </span>
          </div>

          {/* Interactive pulsing LIVE TELEMETRY indicator + tooltip popover */}
          <div ref={triggerWrapRef} className="relative flex shrink-0 items-center">
            <button
              type="button"
              aria-expanded={popoverOpen}
              onClick={() => setPopoverOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-md px-1.5 py-0.5 text-[10px] tracking-widest text-[#D1D5DB] uppercase transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              <span
                className="relative flex h-2 w-2 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
              </span>
              <span>LIVE TELEMETRY</span>
            </button>

            {popoverOpen && (
              <div
                role="status"
                aria-live="polite"
                className="absolute right-0 bottom-full z-40 mb-3 w-[min(86vw,24rem)] rounded-xl border border-white/15 bg-[#0D1016]/95 px-4 py-3 text-left font-sans text-xs leading-relaxed tracking-normal text-[#E5E7EB] shadow-[0_18px_48px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl"
              >
                Automated 6-hour scanner active • All {verifiedCount} free tiers
                verified with zero paywall traps.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
