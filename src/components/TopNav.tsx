import {
  BookOpen,
  Check,
  ChevronRight,
  Coffee,
  Compass,
  Menu,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { AppLink, normalizePathname } from '../utils/navigation';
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

type PopoverElement = HTMLDivElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
  matches: (selector: string) => boolean;
};

export function TopNav({
  brandName,
  currentPath,
  justShared,
  onShareStatus,
  verifiedCount = 76,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const sheetId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<PopoverElement | null>(null);

  const normalizedCurrentPath = normalizePathname(
    currentPath ||
      (typeof window !== 'undefined' ? window.location.pathname : '/')
  );

  const isNavActive = (href: string) => {
    const target = normalizePathname(href);
    if (target === '/') {
      return (
        normalizedCurrentPath === '/' ||
        normalizedCurrentPath.startsWith('/tool/')
      );
    }
    return (
      normalizedCurrentPath === target ||
      normalizedCurrentPath.startsWith(`${target}/`)
    );
  };

  const closeSheet = () => {
    const el = sheetRef.current;
    if (el && typeof el.hidePopover === 'function') {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Fallback below
      }
    }
    setMenuOpen(false);
  };

  const openSheet = () => {
    const el = sheetRef.current;
    if (el && typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
        setMenuOpen(true);
        return;
      } catch {
        // Fallback for older browsers without Popover API
      }
    }
    setMenuOpen(true);
  };

  const toggleSheet = () => {
    if (menuOpen) {
      closeSheet();
    } else {
      openSheet();
    }
  };

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      const evt = e as Event & { newState?: string };
      setMenuOpen(evt.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  useEffect(() => {
    closeSheet();
  }, [currentPath]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSheet();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const sheetTiles = [
    {
      href: '/',
      label: 'Tools',
      description: `Explore all ${verifiedCount} audited $0 AI tools`,
      icon: Compass,
    },
    {
      href: '/guides',
      label: 'Guides',
      description: 'Step-by-step zero-cost playbooks',
      icon: BookOpen,
    },
    {
      href: '/about',
      label: 'About',
      description: 'How our 6-hour paywall audit works',
      icon: ShieldCheck,
    },
  ] as const;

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
                className={`optical-pill optical-trim shrink-0 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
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

        {/* Mobile (< 768px): Minimal single hamburger trigger opening Top-Layer Bento Sheet */}
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls={sheetId}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={toggleSheet}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] border-t-white/15 bg-[#0E1218]/75 text-[#E5E7EB] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white/20 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Fallback backdrop when native Popover API is unavailable */}
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={closeSheet}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden supports-[selector(:popover-open)]:hidden"
        />
      )}

      {/* Spring-Physics Top-Layer Bottom-Anchored Bento Sheet */}
      <div
        ref={sheetRef}
        id={sheetId}
        popover="auto"
        data-open={menuOpen ? 'true' : 'false'}
        role="dialog"
        aria-label="Navigation menu"
        className="bento-menu-sheet sheet-lock squircle-sheet squircle-card sheet-spring overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-2.5 md:hidden"
      >
        {/* Centered drag-handle pill */}
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />

        {/* Sheet header with top-right × close button */}
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <BrandMark size={22} className="h-[22px] w-[22px]" />
            <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-[#F4F7F5]">
              Navigate
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              triggerRef.current?.focus();
            }}
            aria-label="Close menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#CBD5D0] transition-all hover:bg-white/[0.1] hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Staggered Bento Navigation Action Tiles (sibling-index()) */}
        <nav aria-label="Mobile navigation" className="space-y-2">
          {sheetTiles.map((tile) => {
            const Icon = tile.icon;
            const active = isNavActive(tile.href);
            return (
              <AppLink
                key={tile.href}
                href={tile.href}
                aria-current={active ? 'page' : undefined}
                onClick={closeSheet}
                className={`bento-sheet-item squircle-2xl squircle-card flex items-center gap-3.5 border px-3.5 py-3 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  active
                    ? 'liquid-emerald-glass border-emerald-400/35 bg-[#10B981]/[0.14] text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'border-white/[0.08] border-t-white/15 bg-white/[0.03] text-[#E5E7EB] hover:border-white/20 hover:bg-white/[0.06]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    active
                      ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/[0.09] bg-[#0F1412]/90 text-[#9BA8A2]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#F4F7F5]">
                    {tile.label}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-[#8F9D97]">
                    {tile.description}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#6F7F78]"
                  aria-hidden="true"
                />
              </AppLink>
            );
          })}

          {/* Share tile */}
          <button
            type="button"
            onClick={() => {
              onShareStatus();
              closeSheet();
            }}
            className="bento-sheet-item squircle-2xl squircle-card flex w-full cursor-pointer items-center gap-3.5 border border-white/[0.08] border-t-white/15 bg-white/[0.03] px-3.5 py-2.5 text-left active:scale-[0.985] hover:border-white/20 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-[#0F1412]/90 text-[#9BA8A2]"
            >
              {justShared ? (
                <Check className="h-4 w-4 text-[#10B981]" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </span>
            <span className="min-w-0 flex-1 font-display text-[14px] font-semibold text-[#E5E7EB]">
              {justShared ? 'Link Copied' : 'Share FreeAI Nexus'}
            </span>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-[#6F7F78]"
              aria-hidden="true"
            />
          </button>

          {/* Emerald-Rimmed Craftsmanship Support Card */}
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeSheet}
            className="bento-sheet-item liquid-emerald-glass squircle-2xl squircle-card mt-3 flex w-full items-center gap-3.5 border border-emerald-400/35 border-t-emerald-300/50 bg-gradient-to-br from-emerald-500/[0.16] via-[#0F1A16]/90 to-[#0B1210]/95 px-4 py-3.5 text-left shadow-[inset_0_1px_0_rgba(167,243,208,0.22),0_12px_32px_-16px_rgba(16,185,129,0.5)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-300/40 bg-emerald-400/20 text-emerald-200"
            >
              <Coffee className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[15px] font-semibold leading-tight tracking-[-0.015em] text-emerald-100">
                Fuel the Index
              </span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-emerald-200/80">
                Keep all {verifiedCount} tools $0 &amp; ad-free • Support on Ko-fi
              </span>
            </span>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-emerald-300/80"
              aria-hidden="true"
            />
          </a>
        </nav>
      </div>
    </header>
  );
}
