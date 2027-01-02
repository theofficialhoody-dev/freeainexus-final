import {
  ArrowUpRight,
  Check,
  Code2,
  Image,
  MessageSquare,
  Music,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import { AppLink } from '../utils/navigation';
import { triggerHaptic } from '../utils/motion';
import { getFrictionlessBadge } from '../utils/router';
import { getToolSlug } from '../utils/seo';

interface ToolCardProps {
  model: RadarModel;
  onLaunch?: (model: RadarModel) => void;
  onAddToStack?: (model: RadarModel) => void;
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

export function ToolCard({ model, onAddToStack }: ToolCardProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  const accessBadge = getFrictionlessBadge(model);
  const slug = getToolSlug(model);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const handleAddClick = () => {
    if (!onAddToStack) return;
    triggerHaptic();
    onAddToStack(model);
    setJustAdded(true);
    if (addedTimerRef.current) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  };

  return (
    <article className="bento-stagger squircle-card squircle-2xl group flex h-full flex-col border border-[rgba(255,255,255,0.08)] border-t border-t-white/15 bg-[#0F1412]/72 p-3.5 text-left shadow-[0_10px_28px_-16px_rgba(0,0,0,0.68)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-emerald-400/35 hover:bg-[#131A17]/86 hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.78),0_0_20px_-12px_rgba(16,185,129,0.28)] active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:p-4">
      <div className="bento-scroll-focus flex h-full flex-col justify-between gap-3 sm:gap-3.5">
        <AppLink
          href={`/tool/${slug}`}
          className="flex flex-1 flex-col gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70"
        >
          {/* Top Row: Real Favicon Badge (with SVG Category Fallback) + Optical-Trim Tier Badge */}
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
              className={`optical-pill optical-trim inline-flex shrink-0 items-center rounded-full px-2 py-1.5 text-[10.5px] font-medium whitespace-nowrap tabular-nums ${
                accessBadge.tone === 'emerald'
                  ? 'bg-emerald-500/[0.12] text-emerald-300'
                  : 'bg-white/[0.06] text-[#CBD5D0]'
              }`}
            >
              {accessBadge.label}
            </span>
          </div>

          {/* Title + Full Description (Zero awkward mid-sentence truncation) */}
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F7F5] transition-colors group-hover:text-emerald-200 sm:text-[15px]">
              {model.name}
            </h3>
            <p className="bento-desc-expand pretty-copy mt-1.5 text-[11.5px] leading-[1.48] text-[#95A39D] sm:text-[12.5px]">
              {model.purpose}
            </p>
          </div>
        </AppLink>

        {/* Footer: Tactile + Stack action on left, Explore ↗ link on right */}
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Add ${model.name} to active 3-step loadout`}
            className={`optical-pill optical-trim inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              justAdded
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-emerald-400/40 hover:bg-emerald-500/[0.12] hover:text-emerald-200'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>✓ Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3 w-3 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Stack</span>
              </>
            )}
          </button>

          <AppLink
            href={`/tool/${slug}`}
            className="optical-pill optical-trim inline-flex items-center gap-0.5 rounded-md py-1 text-[11.5px] font-medium whitespace-nowrap text-[#9BA8A2] transition-colors hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <span>Explore</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-[#10B981]/85 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300"
              aria-hidden="true"
            />
          </AppLink>
        </div>
      </div>
    </article>
  );
}
