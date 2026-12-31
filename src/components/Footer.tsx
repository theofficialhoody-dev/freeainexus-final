import { AppLink } from '../utils/navigation';
import { SupportButton } from './SupportButton';

interface FooterProps {
  lastChecked: string;
}

const FOOTER_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/guides', label: 'Guides' },
  { href: '/about', label: 'About Us' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/contact', label: 'Contact Us' },
] as const;

export function Footer({ lastChecked }: FooterProps) {
  return (
    <footer className="relative z-40 px-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/[0.06] py-6 text-xs text-[#9CA3AF] lg:flex-row">
        <p className="font-mono tabular-nums">
          FreeAI Nexus · Verified {lastChecked}
        </p>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2"
        >
          {FOOTER_LINKS.map((link, idx) => (
            <span key={link.href} className="inline-flex items-center gap-3">
              {idx > 0 && (
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
              )}
              <AppLink
                href={link.href}
                className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
              >
                {link.label}
              </AppLink>
            </span>
          ))}
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <SupportButton placement="footer" />
        </nav>
      </div>
    </footer>
  );
}
