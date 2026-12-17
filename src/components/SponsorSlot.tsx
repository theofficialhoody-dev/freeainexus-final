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

const ADVERTISE_HREF =
  'mailto:sponsor@freeainexus.com?subject=Advertising%20Inquiry%20-%20freeainexus.';

export function SponsorSlot({
  spotlightTool,
  paidSponsor,
  isPaidSponsor = false,
}: SponsorSlotProps) {
  const isSponsored = Boolean(isPaidSponsor || paidSponsor);
  const badgeLabel = isSponsored ? 'SPONSORED' : 'NEXUS PICK';
  const displayName = paidSponsor?.name || spotlightTool.name;
  const displayDescription = paidSponsor?.description || spotlightTool.purpose;
  const targetUrl =
    paidSponsor?.url || spotlightTool.affiliateUrl || spotlightTool.url;
  const ctaText = paidSponsor?.ctaLabel || `Try ${displayName}`;

  return (
    <aside
      aria-label={isSponsored ? 'Sponsored placement' : 'Nexus Pick spotlight'}
      className="mx-auto w-full max-w-6xl border-y border-white/[0.06] py-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="shrink-0 font-mono text-[10px] font-semibold tracking-widest text-[#10B981] uppercase">
            {badgeLabel}
          </span>
          <span className="font-display text-sm font-semibold text-white">
            {displayName}
          </span>
          <span className="text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
            {displayDescription}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-5">
          <a
            href={targetUrl}
            target="_blank"
            rel={isSponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-white transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap"
          >
            <span>{ctaText}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          </a>

          <span aria-hidden="true" className="text-white/15">
            ·
          </span>

          <a
            href={ADVERTISE_HREF}
            className="font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap"
          >
            Advertise →
          </a>
        </div>
      </div>
    </aside>
  );
}
