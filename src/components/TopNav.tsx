import { Check, ChevronRight } from 'lucide-react';
import { LiquidGlass } from 'liquid-glass-web-react';
import { useEffect, useRef, useState } from 'react';
import { PaywallAlert } from '../types/radar';
import { BrandMark } from './BrandLogo';

interface TopNavProps {
  brandName: string;
  verifiedCount: number;
  alerts: PaywallAlert[];
  activeAlertIndex: number;
  justShared: boolean;
  onNextAlert: () => void;
  onSelectAlertTarget: (toolName: string) => void;
  onShareStatus: () => void;
}

export function TopNav({
  brandName,
  verifiedCount,
  alerts,
  activeAlertIndex,
  justShared,
  onNextAlert,
  onSelectAlertTarget,
  onShareStatus,
}: TopNavProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [pillWidth, setPillWidth] = useState(218);
  const telemetryRef = useRef<HTMLDivElement>(null);
  const pillButtonRef = useRef<HTMLButtonElement>(null);

  const currentAlert =
    alerts.length > 0 ? alerts[activeAlertIndex % alerts.length] : null;

  useEffect(() => {
    const el = pillButtonRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const next = Math.ceil(el.getBoundingClientRect().width);
      if (next > 40) setPillWidth(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [verifiedCount]);

  useEffect(() => {
    if (!popoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        telemetryRef.current &&
        !telemetryRef.current.contains(e.target as Node)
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

  return (
    <header className="relative z-40 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-6 sm:px-6 sm:pt-8">
      {/* Top-Left: Exact Radar-Ghost SVG Lockup + freeainexus. */}
      <a
        href="#top"
        aria-label={brandName}
        className="inline-flex shrink-0 items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
      >
        <BrandMark size={34} />
        <span className="inline-flex items-baseline font-display text-[21px] leading-none tracking-[-0.045em] lowercase sm:text-[24px]">
          <span className="font-bold text-white">freeai</span>
          <span className="font-medium text-[#9CA3AF]">nexus.</span>
        </span>
      </a>

      {/* Top-Right: Floating LiquidGlass Telemetry Pill + Share */}
      <div
        ref={telemetryRef}
        className="relative flex flex-wrap items-center gap-3 sm:gap-4"
      >
        <LiquidGlass
          x={0.5}
          y={0.5}
          width={pillWidth}
          height={34}
          radius="auto"
          strength={0.08}
          chromaticAberration={0.2}
          edgeHighlight={0.28}
          glow={0.08}
          shadow="0 0 0 1px rgba(255,255,255,0.18), 0 8px 24px rgba(0,0,0,0.45)"
          className="inline-flex rounded-full bg-white/[0.03]"
        >
          <button
            ref={pillButtonRef}
            type="button"
            aria-expanded={popoverOpen}
            onClick={() => setPopoverOpen((prev) => !prev)}
            className="inline-flex h-[34px] items-center gap-2 rounded-full px-3.5 font-mono text-[11px] font-medium tracking-wide tabular-nums text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
          >
            <span
              className="relative flex h-2 w-2 shrink-0 items-center justify-center"
              aria-hidden="true"
            >
              <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span>
              <span className="text-white">{verifiedCount} VERIFIED FREE</span>
              <span className="hidden sm:inline"> · 0 PAYWALLS</span>
            </span>
          </button>
        </LiquidGlass>

        <button
          type="button"
          onClick={onShareStatus}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded px-1.5 py-1 whitespace-nowrap"
        >
          {justShared ? (
            <>
              <Check className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
              <span className="text-[#10B981]">COPIED</span>
            </>
          ) : (
            <span>SHARE</span>
          )}
        </button>

        {/* Interactive Paywall Shield Popover on click */}
        {popoverOpen && currentAlert && (
          <div
            role="region"
            aria-label="Paywall Shield alert"
            className="absolute right-0 top-full mt-3 w-[min(92vw,26rem)] rounded-2xl border border-white/[0.12] bg-[#0D1016]/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-md"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#10B981] uppercase">
                Paywall Shield
              </span>
              {alerts.length > 1 && (
                <button
                  type="button"
                  onClick={onNextAlert}
                  aria-label={`Next alert (${(activeAlertIndex % alerts.length) + 1} of ${alerts.length})`}
                  className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-[#9CA3AF] transition-colors hover:text-white"
                >
                  <span>
                    {(activeAlertIndex % alerts.length) + 1}/{alerts.length}
                  </span>
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectAlertTarget(currentAlert.targetToolName);
                setPopoverOpen(false);
              }}
              className="text-left text-xs leading-relaxed text-[#E5E7EB] transition-colors hover:text-white focus-visible:outline-none"
            >
              {currentAlert.headline}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
