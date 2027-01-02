import { Check, Share2 } from 'lucide-react';
import { AppLink } from '../utils/navigation';
import { BrandMark } from './BrandLogo';
import { SupportButton } from './SupportButton';

interface TopNavProps {
  brandName: string;
  currentPath: string;
  justShared: boolean;
  onShareStatus: () => void;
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
}: TopNavProps) {
  const isNavActive = (href: string) => {
    if (href === '/') {
      return currentPath === '/' || currentPath.startsWith('/tool/');
    }
    return currentPath === href || currentPath.startsWith(`${href}/`);
  };

  return (
    <header className="relative z-40 mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 pt-5 sm:gap-8 sm:px-6 sm:pt-7">
      {/* Left: Brand Lockup + Compact Uniform Primary Nav (zero mobile overflow) */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-8">
        <AppLink
          href="/"
          aria-label={brandName}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap sm:gap-2"
        >
          <BrandMark size={34} className="h-7 w-7 sm:h-[34px] sm:w-[34px]" />
          <span className="inline-flex items-baseline font-display text-[16px] leading-none tracking-[-0.045em] lowercase sm:text-[24px]">
            <span className="font-bold text-white">freeai</span>
            <span className="font-medium text-[#9CA3AF]">nexus</span>
          </span>
        </AppLink>

        <nav
          aria-label="Primary navigation"
          className="flex min-w-0 items-center gap-1 sm:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const active = isNavActive(link.href);
            return (
              <AppLink
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:px-3.5 sm:py-1.5 sm:text-sm ${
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
      </div>

      {/* Right: Single Smoked-Glass Action Pill + Matching Share Icon Button */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <SupportButton placement="header" />

        <button
          type="button"
          onClick={onShareStatus}
          aria-label={justShared ? 'Link copied' : 'Share'}
          title={justShared ? 'Copied' : 'Share'}
          className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-[34px] sm:w-[34px] ${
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
    </header>
  );
}
