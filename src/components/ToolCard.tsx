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

export function ToolCard({ model }: ToolCardProps) {
  const accessBadge = getFrictionlessBadge(model);
  const categoryLabel = getShortCategoryLabel(model);
  const slug = getToolSlug(model);
  const detailHref = `/tool/${slug}`;

  return (
    <AppLink
      href={detailHref}
      className="group flex h-full flex-col justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#0C1016]/55 p-6 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_28px_-14px_rgba(0,0,0,0.62)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#10B981]/40 hover:bg-[#10151D]/72 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_18px_40px_-14px_rgba(0,0,0,0.75),0_0_24px_-12px_rgba(16,185,129,0.28)] active:translate-y-0 active:scale-[0.99] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70"
    >
      {/* Element 1: Crisp Tool Name + ONE Frictionless Access Label */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-[17px] font-semibold leading-snug tracking-tight text-white transition-colors duration-200 group-hover:text-emerald-200">
          {model.name}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums ${
            accessBadge.tone === 'emerald'
              ? 'border-[#10B981]/30 bg-[#10B981]/[0.12] text-[#34D399]'
              : 'border-white/[0.12] bg-white/[0.05] text-[#CBD5E1]'
          }`}
        >
          {accessBadge.label}
        </span>
      </div>

      {/* Element 2: One Sharp Human Sentence (2 Lines Max) */}
      <p className="line-clamp-2 text-[14.5px] leading-relaxed text-[#CBD5E1]/90">
        {model.purpose}
      </p>

      {/* Element 3: Muted Category Label + Minimal Explore Link */}
      <div className="flex items-center justify-between gap-3 pt-1 text-xs">
        <span className="text-[#9CA3AF]/85">{categoryLabel}</span>
        <span className="font-medium text-[#10B981] transition-transform duration-200 group-hover:translate-x-0.5">
          Explore →
        </span>
      </div>
    </AppLink>
  );
}
