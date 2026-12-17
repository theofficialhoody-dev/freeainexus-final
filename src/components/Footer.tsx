import { ComplianceDocId } from './ComplianceModal';

interface FooterProps {
  lastChecked: string;
  onOpenDoc: (doc: ComplianceDocId) => void;
}

const SUBMIT_MAILTO =
  'mailto:hello@freeainexus.com?subject=' +
  encodeURIComponent('freeainexus. — Submit a Free Tool / Report Paywall') +
  '&body=' +
  encodeURIComponent(
    'Tool Name:\nOfficial Free URL:\nCategory:\nFree-Tier Limits (no card?):\n'
  );

export function Footer({ lastChecked, onOpenDoc }: FooterProps) {
  return (
    <footer className="border-t border-[#1F2937] bg-[#0B0D11] py-8">
      <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#9CA3AF] md:flex-row md:items-center sm:px-6">
        <p className="font-mono tabular-nums">
          freeainexus. Verified: {lastChecked} • Automated Uptime &amp; Free-Tier Checks
        </p>

        <nav
          aria-label="Compliance and editorial links"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          <button
            type="button"
            onClick={() => onOpenDoc('methodology')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            How We Verify
          </button>
          <button
            type="button"
            onClick={() => onOpenDoc('privacy')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onOpenDoc('disclosure')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Disclosure
          </button>
          <a
            href={SUBMIT_MAILTO}
            className="text-xs font-medium text-[#10B981] transition-colors hover:text-emerald-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Submit a Tool
          </a>
        </nav>
      </div>
    </footer>
  );
}
