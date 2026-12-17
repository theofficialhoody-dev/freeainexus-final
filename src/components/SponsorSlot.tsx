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
      className="mx-auto w-full max-w-7xl"
    >
      <div className="flex min-h-[72px] w-full flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#11141B]/80 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <span className="mt-0.5 shrink-0 rounded border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#9CA3AF] sm:mt-0">
            {badgeLabel}
          </span>
          <div className="min-w-0 text-left">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-semibold text-[#10B981] whitespace-nowrap">
                100% Free Spotlight
              </span>
              <span className="text-[#9CA3AF]/40" aria-hidden="true">
                ·
              </span>
              <span className="font-display text-sm font-semibold text-white">
                {displayName}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
              {displayDescription}
            </p>
          </div>
        </div>

        <a
          href={targetUrl}
          target="_blank"
          rel={isSponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
        >
          <span>{ctaText}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}
