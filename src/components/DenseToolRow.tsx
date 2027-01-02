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
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { getFrictionlessBadge } from '../utils/router';
import { getToolSlug } from '../utils/seo';

interface DenseToolRowProps {
  model: RadarModel;
  onLaunch?: (model: RadarModel) => void;
  onAddToStack?: (model: RadarModel) => void;
}

function getToolDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function RowFallbackIcon({ category }: { category: string }) {
  switch (category) {
    case 'Coding & Agents':
      return <Code2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />;
    case 'Image & Video':
      return <Image className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />;
    case 'Music & Audio':
      return <Music className="h-3.5 w-3.5 text-teal-200" aria-hidden="true" />;
    case 'Chat & Research':
      return <MessageSquare className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />;
    default:
      return <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />;
  }
}

export function DenseToolRow({
  model,
  onLaunch,
  onAddToStack,
}: DenseToolRowProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  const badge = getFrictionlessBadge(model);
  const slug = getToolSlug(model);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;
  const href = model.affiliateUrl || model.url;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleAdd = () => {
    if (!onAddToStack) return;
    triggerHaptic();
    onAddToStack(model);
    setJustAdded(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="group flex min-h-[44px] items-center gap-2.5 px-3 py-2 transition-colors hover:bg-white/[0.04] sm:gap-3 sm:px-4">
      {/* Favicon */}
      <span
        aria-hidden="true"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#0A0E0C]"
      >
        {faviconUrl && !faviconFailed ? (
          <img
            src={faviconUrl}
            alt=""
            width={15}
            height={15}
            loading="lazy"
            decoding="async"
            onError={() => setFaviconFailed(true)}
            className="h-[15px] w-[15px] rounded-[3px] object-contain"
          />
        ) : (
          <RowFallbackIcon category={model.category} />
        )}
      </span>

      {/* Name + exact free limit */}
      <AppLink
        href={`/tool/${slug}`}
        className="flex min-w-0 flex-1 items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
      >
        <span className="truncate font-display text-[13px] font-semibold tracking-[-0.01em] text-[#F4F7F5] transition-colors group-hover:text-emerald-200 sm:text-[13.5px]">
          {model.name}
        </span>
        <span className="hidden min-w-0 truncate font-mono text-[10.5px] text-[#7E8F88] md:inline">
          {model.freeReality}
        </span>
      </AppLink>

      {/* Free tier pill */}
      <span
        className={`optical-pill optical-trim hidden shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap sm:inline-flex ${
          badge.tone === 'emerald'
            ? 'bg-emerald-500/[0.12] text-emerald-300'
            : 'bg-white/[0.06] text-[#CBD5D0]'
        }`}
      >
        {badge.label}
      </span>

      {/* Mobile compact allowance dot/label */}
      <span
        className={`optical-pill optical-trim inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[9.5px] font-medium whitespace-nowrap sm:hidden ${
          badge.tone === 'emerald'
            ? 'bg-emerald-500/[0.12] text-emerald-300'
            : 'bg-white/[0.06] text-[#CBD5D0]'
        }`}
      >
        {model.runsLocally
          ? 'Local'
          : model.noSignup
            ? 'No Sign-Up'
            : model.status === 'green'
              ? 'Unlimited'
              : 'Free Tier'}
      </span>

      {/* + Stack compact button */}
      <button
        type="button"
        onClick={handleAdd}
        aria-label={`Add ${model.name} to active 3-step loadout`}
        className={`optical-pill optical-trim inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 text-[10.5px] font-medium whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
          justAdded
            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
            : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/40 hover:bg-emerald-500/[0.12] hover:text-emerald-200'
        }`}
      >
        {justAdded ? (
          <>
            <Check className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
            <span className="hidden min-[400px]:inline">Added</span>
          </>
        ) : (
          <>
            <Plus className="h-3 w-3 shrink-0 text-[#10B981]" aria-hidden="true" />
            <span className="hidden min-[400px]:inline">Stack</span>
          </>
        )}
      </button>

      {/* Direct launch ↗ */}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Launch ${model.name}`}
        title={`Launch ${model.name}`}
        onClick={() => {
          triggerHaptic();
          onLaunch?.(model);
        }}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-emerald-300 transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
      >
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}
