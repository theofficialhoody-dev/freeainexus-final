import { Check, Coffee, Menu, Share2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { AppLink } from '../utils/navigation';
import { BrandMark } from './BrandLogo';
import { KOFI_URL, SupportButton } from './SupportButton';

interface TopNavProps {
  brandName: string;
  currentPath: string;
  justShared: boolean;
  onShareStatus: () => void;
  verifiedCount?: number;
}

const NAV_LINKS = [
  { href: '/', label: 'Tools' },
  { href: '/guides', label: 'Guides' },
  { href: '/about', label: 'About' },
] as const;

export function TopNav({
  brandName,
  currentPath,
  justShared,
  onShareStatus,
  verifiedCount = 76,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const isNavActive = (href: string) => {
    if (href === '/') {
      return currentPath === '/' || currentPath.startsWith('/tool/');
    }
    return currentPath === href || currentPath.startsWith(`${href}/`);
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="relative z-40 mx-auto max-w-6xl px-4 pt-[calc(env(safe-area-inset-top)+1rem)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <div className="flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark (sole left element on mobile) */}
        <AppLink
          href="/"
          aria-label={brandName}
          className="inline-flex shrink-0 items-center gap-2 rounded-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <BrandMark size={34} className="h-7 w-7 sm:h-[34px] sm:w-[34px]" />
          <span className="inline-flex items-baseline font-display text-[18px] leading-none tracking-[-0.045em] lowercase sm:text-[24px]">
            <span className="font-bold text-white">freeai</span>
            <span className="font-medium text-[#9CA3AF]">nexus</span>
          </span>
        </AppLink>

        {/* Zone 2: Primary nav links (desktop >= 768px only) */}
        <nav
          aria-label="Primary navigation"
          className="hidden min-w-0 items-center gap-2 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isNavActive(link.href);
            return (
              <AppLink
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  active
                    ? 'bg-white/[0.08] text-white'
                    : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {link.label}
              </AppLink>
            );
          })}
        </nav>

        {/* Zone 3: Desktop actions (>= 768px) */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <SupportButton placement="header" />

          <button
            type="button"
            onClick={onShareStatus}
            aria-label={justShared ? 'Link copied' : 'Share'}
            title={justShared ? 'Copied' : 'Share'}
            className={`inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              justShared
                ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                : 'border-white/15 bg-[#11151E]/85 text-[#9CA3AF] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#10B981]/45 hover:text-white'
            }`}
          >
            {justShared ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile (< 768px): Minimal single hamburger trigger */}
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls={drawerId}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-[#0E1218]/75 text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white/20 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile smoked-glass drawer with dedicated top-right × close button */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          />
          <nav
            id={drawerId}
            aria-label="Mobile navigation"
            className="support-popover-enter fixed inset-x-4 top-[72px] z-50 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0E0D]/95 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_24px_64px_rgba(0,0,0,0.85)] backdrop-blur-2xl md:hidden"
          >
            {/* Drawer Header with explicit accessible × close button */}
            <div className="flex items-center justify-between px-2 pb-2 pt-0.5">
              <span className="text-xs font-medium text-[#9CA3AF]">Menu</span>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#CBD5E1] transition-colors duration-200 hover:bg-white/[0.08] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isNavActive(link.href);
                return (
                  <AppLink
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      active
                        ? 'bg-[#10B981]/[0.14] text-white'
                        : 'text-[#CBD5E1] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    {link.label}
                  </AppLink>
                );
              })}
            </div>

            <div className="my-2.5 h-px bg-white/[0.08]" aria-hidden="true" />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onShareStatus();
                  setMenuOpen(false);
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-4 text-left text-[15px] font-medium text-[#CBD5E1] transition-colors duration-200 hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                {justShared ? (
                  <Check className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                )}
                <span>{justShared ? 'Link Copied' : 'Share FreeAI Nexus'}</span>
              </button>

              <a
                href={KOFI_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[52px] w-full items-start gap-3 rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.12] px-4 py-3 text-left transition-colors duration-200 hover:bg-[#10B981]/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <Coffee
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-tight text-emerald-100">
                    Fuel the Index
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-emerald-200/75">
                    Keep all {verifiedCount} tools $0 &amp; ad-free • Support on Ko-fi
                  </span>
                </span>
              </a>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
