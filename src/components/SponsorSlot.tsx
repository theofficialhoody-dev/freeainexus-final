import { ArrowUpRight } from 'lucide-react';
import { RadarModel } from '../types/radar';

interface PaidSponsorConfig {
  name: string;
  description: string;
  url: string;
  ctaLabel?: string;
}

interface SponsorSlotProps {
  spotlightTool: RadarModel;
  paidSponsor?: PaidSponsorConfig;
  isPaidSponsor?: boolean;
}

export function SponsorSlot({
  spotlightTool,
  paidSponsor,
  isPaidSponsor = false,
}: SponsorSlotProps) {
  const isSponsored = Boolean(isPaidSponsor || paidSponsor);
  const badgeLabel = isSponsored ? 'SPONSORED' : 'RADAR PICK';
  const displayName = paidSponsor?.name || spotlightTool.name;
  const displayDescription = paidSponsor?.description || spotlightTool.purpose;
  const targetUrl =
    paidSponsor?.url || spotlightTool.affiliateUrl || spotlightTool.url;
  const ctaText = paidSponsor?.ctaLabel || `Try ${displayName}`;

  return (
    <aside
      aria-label={isSponsored ? 'Sponsored placement' : 'Radar Pick spotlight'}
      className="mx-auto mt-6 w-full max-w-[728px]"
    >
      <div className="flex min-h-[50px] md:min-h-[84px] w-full flex-row items-center justify-between gap-4 rounded-xl border border-[#1F2937] bg-[#0B0D11] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 rounded border border-[#1F2937] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#9CA3AF]">
            {badgeLabel}
          </span>
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#10B981] whitespace-nowrap">
                100% Free Spotlight
              </span>
              <span className="text-[#9CA3AF]/40" aria-hidden="true">
                ·
              </span>
              <span className="truncate text-xs sm:text-sm font-semibold text-white">
                {displayName}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#9CA3AF]">
              {displayDescription}
            </p>
          </div>
        </div>

        <a
          href={targetUrl}
          target="_blank"
          rel={isSponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
        >
          <span>{ctaText}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}
