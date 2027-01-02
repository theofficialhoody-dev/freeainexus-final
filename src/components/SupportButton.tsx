import { ArrowRight, Coffee, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export const KOFI_URL = 'https://ko-fi.com/hxxdy';

interface SupportButtonProps {
  placement?: 'header' | 'footer';
}

export function SupportButton({ placement = 'header' }: SupportButtonProps) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isFooter = placement === 'footer';

  const triggerClassName = isFooter
    ? `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap shrink-0 ${
        open
          ? 'border-[#10B981]/55 bg-[#11151E] text-white shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]'
          : 'border-white/12 bg-[#11151E]/75 text-[#9CA3AF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-[#10B981]/45 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_20px_-6px_rgba(16,185,129,0.4)]'
      }`
    : `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-wide transition-all duration-200 backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap shrink-0 sm:gap-2 sm:px-3.5 ${
        open
          ? 'border-[#10B981]/60 bg-[#11151E]/95 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_0_24px_-4px_rgba(16,185,129,0.45)]'
          : 'border-white/15 bg-[#11151E]/85 text-[#D1D5DB] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#10B981]/50 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_0_22px_-6px_rgba(16,185,129,0.45)]'
      }`;

  const desktopAnchorClass = isFooter
    ? 'sm:bottom-full sm:mb-3 sm:top-auto'
    : 'sm:top-full sm:mt-3 sm:bottom-auto';

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? popoverId : undefined}
        title="Optional Ko-fi tip to help cover hosting and keep FreeAI Nexus $0 & ad-free"
        onClick={() => setOpen((prev) => !prev)}
        className={`nexus-tactile ${triggerClassName}`}
      >
        <Coffee
          className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
          aria-hidden="true"
        />
        <span>
          {isFooter ? (
            'Fuel the Index • $0 & Ad-Free'
          ) : (
            <>
              Fuel
              <span className="hidden sm:inline"> the Index</span>
            </>
          )}
        </span>
      </button>

      {open && (
        <>
          {/* Mobile modal backdrop for small screens */}
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm sm:hidden"
          />

          <div
            id={popoverId}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            className={`nexus-glass-card support-popover-enter fixed inset-x-4 bottom-4 z-50 rounded-2xl p-5 text-left sm:absolute sm:inset-x-auto sm:right-0 sm:w-[21.5rem] ${desktopAnchorClass}`}
          >
            {/* Header row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#10B981]/10">
                  <Coffee
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                </span>
                <h3
                  id={titleId}
                  className="font-display text-sm font-bold tracking-tight text-white"
                >
                  Keep freeainexus free
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label="Close support panel"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#9CA3AF] transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Mission line */}
            <p className="mt-3 text-xs leading-relaxed text-[#9CA3AF]">
              No paywalls. No sponsored rankings. Just 100% free, open-source AI.
              If this index saved you time or money, consider fueling the
              servers.
            </p>

            {/* Primary CTA */}
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 font-display text-xs font-semibold text-[#06080B] shadow-[0_0_24px_-6px_rgba(16,185,129,0.65)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1016] sm:min-h-[40px]"
            >
              <span>Support on Ko-fi</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
