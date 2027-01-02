import {
  ArrowUpRight,
  Check,
  Code2,
  Flag,
  Image,
  MessageSquare,
  Music,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { getFrictionlessBadge } from '../utils/router';
import { getToolSlug } from '../utils/seo';
import {
  buildFlagPaywallHref,
  getLimitNote,
  getTrustMicroLine,
  isNewTool,
} from '../utils/toolTrust';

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
  const isNew = isNewTool(model);
  const trustLine = getTrustMicroLine(model);
  const flagHref = buildFlagPaywallHref(model);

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
    <article
      data-helm-target={`tool-${model.id}`}
      data-helm-tool-id={model.id}
      data-helm-tool={model.name}
      data-helm-desc={model.purpose}
      data-helm-limit={getLimitNote(model)}
      className="bento-stagger nexus-machined-slab nexus-tactile squircle-card squircle-2xl group flex h-full flex-col p-3.5 text-left motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:p-4"
    >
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
              className={`optical-pill optical-trim inline-flex shrink-0 items-center rounded-full px-2 py-1.5 text-[10px] font-medium whitespace-nowrap tabular-nums ${
                accessBadge.tone === 'emerald'
                  ? 'bg-emerald-500/[0.12] text-emerald-300'
                  : 'bg-white/[0.06] text-[#CBD5D0]'
              }`}
            >
              {accessBadge.label}
            </span>
          </div>

          {/* Title (+ inline New pill) + Description */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-display text-[14px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F7F5] transition-colors group-hover:text-emerald-200 sm:text-[15px]">
                {model.name}
              </h3>
              {isNew && (
                <span className="optical-pill optical-trim inline-flex shrink-0 items-center gap-0.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-emerald-200">
                  <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span>New</span>
                </span>
              )}
            </div>
            <p className="bento-desc-expand pretty-copy mt-1.5 text-[11.5px] leading-[1.48] text-[#95A39D] sm:text-[12.5px]">
              {model.purpose}
            </p>
          </div>
        </AppLink>

        {/* Verified metadata line + subtle paywall flag */}
        <p className="flex flex-wrap items-center gap-x-1 gap-y-0.5 font-mono text-[10px] leading-snug tabular-nums text-[#7C8E87]">
          <span>{trustLine}</span>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <AppLink
            href={flagHref}
            title="Report paywall or outdated limit"
            aria-label={`Report paywall or outdated limit for ${model.name}`}
            className="inline-flex items-center justify-center rounded text-[#6E7F78] transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <Flag className="h-2.5 w-2.5" aria-hidden="true" />
          </AppLink>
        </p>

        {/* Clean Footer: + Stack left, Explore ↗ right */}
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-0.5 pt-3">
          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Add ${model.name} to active 3-step loadout`}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              justAdded
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:bg-emerald-500/[0.12] hover:text-emerald-200'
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
