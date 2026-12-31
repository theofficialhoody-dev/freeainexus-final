import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { RadarModel } from '../types/radar';
import { AppLink } from '../utils/navigation';
import {
  getFreeTierBadge,
  getSetupBadge,
  isWebReady,
} from '../utils/router';
import { getToolSlug, getVerifiedLabel } from '../utils/seo';

interface ToolCardProps {
  model: RadarModel;
  onLaunch: (model: RadarModel) => void;
}

export function ToolCard({ model, onLaunch }: ToolCardProps) {
  const freeBadge = getFreeTierBadge(model);
  const setupLabel = getSetupBadge(model);
  const webReady = isWebReady(model);
  const slug = getToolSlug(model);
  const detailHref = `/tool/${slug}`;
  const launchUrl = model.affiliateUrl || model.url;
  const verifiedLabel = getVerifiedLabel(model);

  return (
    <article className="group relative flex h-full flex-col justify-between gap-4 rounded-2xl border border-white/10 border-t-white/[0.16] bg-[#0B0D11]/25 p-5 backdrop-blur-xl transition-all duration-200 hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40">
      <AppLink
        href={detailHref}
        className="flex flex-1 flex-col gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
      >
        {/* Top Row: Tool Name + Free Tier Badge */}
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="font-display text-[17px] font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-[#10B981]">
            {model.name}
          </h3>
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium whitespace-nowrap ${
              freeBadge.tone === 'emerald'
                ? 'border-[#10B981]/30 bg-[#10B981]/[0.09] text-[#10B981]'
                : 'border-amber-400/25 bg-amber-400/[0.07] text-amber-300'
            }`}
          >
            {freeBadge.label}
          </span>
        </div>

        {/* Full Plain-English Description (Zero Truncation) */}
        <p className="text-sm leading-relaxed text-[#CBD5E1]">
          {model.purpose}
        </p>

        {/* Subtle Verified Stamp + Optional Privacy Tag */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#9CA3AF]/85">
            <ShieldCheck
              className="h-3 w-3 shrink-0 text-[#10B981]/80"
              aria-hidden="true"
            />
            <span>{verifiedLabel}</span>
          </span>
          {model.runsLocally && (
            <span className="inline-flex items-center rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2 py-0.5 font-mono text-[9.5px] font-medium text-emerald-300 whitespace-nowrap">
              Runs Locally
            </span>
          )}
        </div>
      </AppLink>

      {/* Bottom Row: Setup Badge + Details Link + Direct Launch External Icon */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap ${
            webReady
              ? 'border-[#10B981]/25 bg-[#10B981]/[0.08] text-[#10B981]'
              : 'border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]'
          }`}
        >
          {setupLabel}
        </span>

        <div className="flex items-center gap-2">
          <AppLink
            href={detailHref}
            className="font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
          >
            Details →
          </AppLink>
          <a
            href={launchUrl}
            target="_blank"
            rel={
              model.affiliateUrl
                ? 'noopener noreferrer sponsored'
                : 'noopener noreferrer'
            }
            onClick={(e) => {
              e.stopPropagation();
              onLaunch(model);
            }}
            aria-label={`Launch ${model.name} free in new tab`}
            title={`Launch ${model.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.05] text-white transition-all hover:border-[#10B981]/50 hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
