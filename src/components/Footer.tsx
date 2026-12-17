import { ComplianceDocId } from './ComplianceModal';
import { SupportButton } from './SupportButton';

interface FooterProps {
  lastChecked: string;
  onOpenDoc: (doc: ComplianceDocId) => void;
}

const SUBMIT_AI_MAILTO =
  'mailto:hello@freeainexus.com?subject=Submit%20an%20AI%20-%20freeainexus.';

export function Footer({ lastChecked, onOpenDoc }: FooterProps) {
  return (
    <footer className="relative z-40 px-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/[0.06] py-6 text-xs text-[#9CA3AF] sm:flex-row">
        <p className="font-mono tabular-nums">
          freeainexus. · Verified {lastChecked}
        </p>

        <nav
          aria-label="Compliance and editorial links"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2"
        >
          <button
            type="button"
            onClick={() => onOpenDoc('methodology')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            How We Verify
          </button>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <button
            type="button"
            onClick={() => onOpenDoc('privacy')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Privacy
          </button>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <button
            type="button"
            onClick={() => onOpenDoc('disclosure')}
            className="text-xs text-[#9CA3AF] transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Disclosure
          </button>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <a
            href={SUBMIT_AI_MAILTO}
            className="text-xs font-medium text-[#10B981] transition-colors hover:text-emerald-300 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap shrink-0"
          >
            Submit an AI
          </a>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <SupportButton placement="footer" />
        </nav>
      </div>
    </footer>
  );
}
