import { AppLink } from '../utils/navigation';
import { SupportButton } from './SupportButton';

interface FooterProps {
  lastChecked: string;
  verifiedCount?: number;
  showAuditPill?: boolean;
}

const FOOTER_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/guides', label: 'Guides' },
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/contact', label: 'Contact' },
  { href: '/llms.txt', label: 'llms.txt' },
] as const;

export function Footer({
  lastChecked,
  verifiedCount = 76,
  showAuditPill = true,
}: FooterProps) {
  return (
    <footer className="relative z-10 px-4 pb-6 pt-6 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 border-t border-white/[0.06] pt-6 text-xs text-[#8A9892] lg:flex-row">
        {/* Live verified audit badge */}
        {showAuditPill && (
          <div
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-[11.5px] tabular-nums text-[#CBD5D0]"
            title={`Last audited ${lastChecked}`}
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span className="whitespace-nowrap">
              All {verifiedCount} tools verified $0
            </span>
          </div>
        )}

        {/* Clean single-row links */}
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
        >
          {FOOTER_LINKS.map((link) => (
            <AppLink
              key={link.href}
              href={link.href}
              className="shrink-0 whitespace-nowrap rounded text-xs text-[#8A9892] transition-colors duration-200 hover:text-[#F4F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              {link.label}
            </AppLink>
          ))}
        </nav>

        {/* Tasteful Fuel the Index pill */}
        <div className="flex flex-col items-center gap-1 lg:items-end">
          <SupportButton placement="footer" />
          <span className="text-[10.5px] text-[#7B8B84]">
            Optional Ko-fi tip · no ads or sponsors
          </span>
        </div>
      </div>
    </footer>
  );
}
