import { ArrowUpRight } from 'lucide-react';
import { RadarModel } from '../types/radar';
import {
  getFreeTierBadge,
  getSetupBadge,
  isWebReady,
} from '../utils/router';

interface ToolCardProps {
  model: RadarModel;
  onSelect: (model: RadarModel) => void;
  onLaunch: (model: RadarModel) => void;
}

export function ToolCard({ model, onSelect, onLaunch }: ToolCardProps) {
  const freeBadge = getFreeTierBadge(model);
  const setupLabel = getSetupBadge(model);
  const webReady = isWebReady(model);
  const launchUrl = model.affiliateUrl || model.url;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(model)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(model);
        }
      }}
      className="group flex h-full cursor-pointer flex-col justify-between gap-4 rounded-2xl border border-white/10 border-t-white/[0.16] bg-[#0B0D11]/25 p-5 backdrop-blur-xl transition-all duration-200 hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
    >
      <div className="space-y-3">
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
      </div>

      {/* Bottom Row: Setup Badge + Explore / Open Actions */}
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

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors group-hover:text-[#10B981]">
            Explore
          </span>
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
            aria-label={`Open ${model.name} free in new tab`}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 font-mono text-[11px] font-medium text-white transition-all hover:border-[#10B981]/50 hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
