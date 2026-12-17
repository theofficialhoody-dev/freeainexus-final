import { Check, Share2 } from 'lucide-react';
import { BrandLockup } from './BrandLogo';

interface TopNavProps {
  brandName: string;
  justShared: boolean;
  onShareStatus: () => void;
}

export function TopNav({ brandName, justShared, onShareStatus }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1F2937] bg-[#0B0D11]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        <a
          href="#top"
          aria-label={brandName}
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <BrandLockup iconSize={40} />
        </a>

        {/* Subtle Radar Heartbeat */}
        <div className="hidden sm:inline-flex items-center gap-2 text-xs font-medium text-[#9CA3AF] whitespace-nowrap shrink-0">
          <span
            className="relative flex h-2 w-2 items-center justify-center"
            aria-hidden="true"
          >
            <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981]" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
          </span>
          <span>Verified Today</span>
        </div>

        <button
          type="button"
          onClick={onShareStatus}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#1F2937] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:border-[#374151] hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap shrink-0"
        >
          {justShared ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span className="text-[#10B981]">Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
              <span>Share Status</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
