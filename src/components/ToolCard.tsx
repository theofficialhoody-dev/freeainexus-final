import { ArrowUpRight } from 'lucide-react';
import { RadarModel } from '../types/radar';
import { AppLink } from '../utils/navigation';
import {
  getFrictionlessBadge,
  getShortCategoryLabel,
} from '../utils/router';
import { getToolSlug } from '../utils/seo';

interface ToolCardProps {
  model: RadarModel;
  onLaunch?: (model: RadarModel) => void;
}

function getMonogram(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'AI';
}

function getCategoryAccent(category: string): string {
  switch (category) {
    case 'Coding & Agents':
      return 'bg-sky-400/[0.12] text-sky-300 border-sky-400/20';
    case 'Image & Video':
      return 'bg-emerald-300/[0.12] text-emerald-200 border-emerald-300/20';
    case 'Music & Audio':
      return 'bg-teal-400/[0.12] text-teal-200 border-teal-400/20';
    default:
      return 'bg-emerald-500/[0.12] text-emerald-300 border-emerald-400/20';
  }
}

export function ToolCard({ model }: ToolCardProps) {
  const accessBadge = getFrictionlessBadge(model);
  const categoryLabel = getShortCategoryLabel(model);
  const slug = getToolSlug(model);
  const monogram = getMonogram(model.name);
  const accentClasses = getCategoryAccent(model.category);

  return (
    <AppLink
      href={`/tool/${slug}`}
      className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-[#0F1412]/68 p-3.5 text-left shadow-[0_10px_28px_-16px_rgba(0,0,0,0.68)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-emerald-400/35 hover:bg-[#131A17]/82 hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.78),0_0_20px_-12px_rgba(16,185,129,0.28)] active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:gap-4 sm:p-4"
    >
      {/* Top Row: Monogram Icon + Access Badge */}
      <div className="flex items-center justify-between gap-2">
        <span
          aria-hidden="true"
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-[11px] font-semibold tracking-tight ${accentClasses}`}
        >
          {monogram}
        </span>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap tabular-nums ${
            accessBadge.tone === 'emerald'
              ? 'bg-emerald-500/[0.12] text-emerald-300'
              : 'bg-white/[0.06] text-[#CBD5D0]'
          }`}
        >
          {accessBadge.label}
        </span>
      </div>

      {/* Title + Compact 1-Line/2-Line Value Prop */}
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F7F5] transition-colors group-hover:text-emerald-200 sm:text-[15px]">
          {model.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-[12px] leading-[1.45] text-[#8F9D97] sm:text-[12.5px]">
          {model.purpose}
        </p>
      </div>

      {/* Minimal Bottom Cue */}
      <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[#7D8C86]">
        <span className="truncate">{categoryLabel}</span>
        <ArrowUpRight
          className="h-3.5 w-3.5 shrink-0 text-[#10B981]/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300"
          aria-hidden="true"
        />
      </div>
    </AppLink>
  );
}
