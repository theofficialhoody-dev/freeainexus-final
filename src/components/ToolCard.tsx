import {
  ArrowUpRight,
  Code2,
  Image,
  MessageSquare,
  Music,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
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

function getToolDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function CategoryFallbackIcon({ category }: { category: string }) {
  switch (category) {
    case 'Coding & Agents':
      return <Code2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />;
    case 'Image & Video':
      return <Image className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />;
    case 'Music & Audio':
      return <Music className="h-3.5 w-3.5 text-teal-200" aria-hidden="true" />;
    case 'Chat & Research':
      return (
        <MessageSquare className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
      );
    default:
      return <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />;
  }
}

export function ToolCard({ model }: ToolCardProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const accessBadge = getFrictionlessBadge(model);
  const categoryLabel = getShortCategoryLabel(model);
  const slug = getToolSlug(model);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;

  return (
    <AppLink
      href={`/tool/${slug}`}
      className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-white/[0.07] border-t border-t-white/15 bg-[#0F1412]/68 p-3.5 text-left shadow-[0_10px_28px_-16px_rgba(0,0,0,0.68)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-emerald-400/35 hover:bg-[#131A17]/82 hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.78),0_0_20px_-12px_rgba(16,185,129,0.28)] active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:gap-4 sm:p-4"
    >
      {/* Top Row: Real Favicon Badge (with SVG Category Fallback) + Access Badge */}
      <div className="flex items-center justify-between gap-2">
        <span
          aria-hidden="true"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 border-t-white/15 bg-[#0A0E0C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          {faviconUrl && !faviconFailed ? (
            <img
              src={faviconUrl}
              alt=""
              width={18}
              height={18}
              loading="lazy"
              decoding="async"
              onError={() => setFaviconFailed(true)}
              className="h-[18px] w-[18px] rounded-[4px] object-contain"
            />
          ) : (
            <CategoryFallbackIcon category={model.category} />
          )}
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
