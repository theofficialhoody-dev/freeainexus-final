import { useEffect, useRef, useState } from 'react';
import { AppLink } from '../utils/navigation';
import { BrandMark } from './BrandLogo';

interface TopNavProps {
  brandName: string;
  currentPath?: string;
  verifiedCount?: number;
  noSignupCount?: number;
  localCount?: number;
  formattedAuditDate?: string;
}

type PopoverElement = HTMLDivElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
  matches: (selector: string) => boolean;
};

export function TopNav({
  brandName,
  currentPath = '/',
  verifiedCount = 76,
  noSignupCount = 0,
  localCount = 0,
  formattedAuditDate = '',
}: TopNavProps) {
  const [auditPopoverOpen, setAuditPopoverOpen] = useState(false);
  const auditPopoverRef = useRef<PopoverElement | null>(null);

  const handleToggleAuditPopover = () => {
    const el = auditPopoverRef.current;
    if (
      el &&
      typeof el.showPopover === 'function' &&
      typeof el.hidePopover === 'function'
    ) {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
          setAuditPopoverOpen(false);
        } else {
          el.showPopover();
          setAuditPopoverOpen(true);
        }
        return;
      } catch {
        // Fallback below
      }
    }
    setAuditPopoverOpen((prev) => !prev);
  };

  useEffect(() => {
    const el = auditPopoverRef.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      const evt = e as Event & { newState?: string };
      setAuditPopoverOpen(evt.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, [currentPath]);

  useEffect(() => {
    if (!auditPopoverOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const el = auditPopoverRef.current;
        if (el && typeof el.hidePopover === 'function') {
          try {
            if (el.matches(':popover-open')) el.hidePopover();
          } catch {
            // ignore
          }
        }
        setAuditPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [auditPopoverOpen]);

  return (
    <header className="relative z-40 mx-auto max-w-6xl px-4 pt-[calc(env(safe-area-inset-top)+0.65rem)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top)+1rem)]">
      <div className="flex h-10 items-center justify-between gap-3">
        {/* Left: Razor-thin Brand Wordmark */}
        <AppLink
          href="/"
          aria-label={brandName}
          className="inline-flex shrink-0 items-center gap-2 rounded-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <BrandMark size={28} className="h-[26px] w-[26px] sm:h-7 sm:w-7" />
          <span className="inline-flex items-baseline font-display text-[17.5px] leading-none tracking-[-0.045em] lowercase sm:text-[21px]">
            <span className="font-bold text-white">freeai</span>
            <span className="font-medium text-[#9CA3AF]">nexus</span>
          </span>
        </AppLink>

        {/* Right: Single Live Audit Telemetry Pill */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={handleToggleAuditPopover}
            aria-haspopup="dialog"
            aria-expanded={auditPopoverOpen}
            aria-controls="audit-telemetry-popover"
            className="audit-pill-anchor optical-pill optical-trim inline-flex min-h-[30px] cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.035] px-2.5 text-[11.5px] font-medium tabular-nums text-[#9FB0A9] backdrop-blur-md transition-all duration-200 hover:border-emerald-400/40 hover:text-[#F4F7F5] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:px-3 sm:text-[12px]"
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span className="whitespace-nowrap">
              {verifiedCount} tools verified $0
            </span>
          </button>

          {/* CSS Anchor-Positioned Live Audit Telemetry Popover */}
          <div
            ref={auditPopoverRef}
            id="audit-telemetry-popover"
            popover="auto"
            data-open={auditPopoverOpen ? 'true' : 'false'}
            role="dialog"
            aria-label="Live zero-paywall audit details"
            className="audit-telemetry-popover sheet-spring sheet-lock squircle-card squircle-2xl border border-white/[0.12] border-t-white/20 bg-[#0C110F]/95 p-4 text-left shadow-[0_24px_60px_-12px_rgba(0,0,0,0.88),0_0_28px_-12px_rgba(16,185,129,0.3)] backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]"
                  aria-hidden="true"
                />
                <span className="font-display text-[13px] font-semibold text-[#F4F7F5]">
                  Live 6-Hour Audit
                </span>
              </div>
              <span className="font-mono text-[10.5px] tabular-nums text-emerald-300">
                0 paywalls
              </span>
            </div>

            <dl className="mt-2.5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                  Verified
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#F4F7F5]">
                  {verifiedCount}
                </dd>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                  No Sign-Up
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-300">
                  {noSignupCount}
                </dd>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                  Local
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-200">
                  {localCount}
                </dd>
              </div>
            </dl>

            <p className="pretty-copy mt-2.5 text-[11.5px] leading-relaxed text-[#95A39D]">
              Automated paywall &amp; free-tier verification checks run every 6
              hours.
              {formattedAuditDate ? (
                <>
                  {' '}
                  Last audited{' '}
                  <span className="font-medium text-[#E5E7EB]">
                    {formattedAuditDate}
                  </span>
                  .
                </>
              ) : null}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
