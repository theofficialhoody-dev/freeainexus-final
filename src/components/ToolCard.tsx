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
      className="group flex h-full flex-col justify-between gap-6 rounded-2xl border border-white/[0.08] bg-[#0B0D11]/35 p-6 text-left backdrop-blur-xl transition-all duration-200 hover:border-[#10B981]/45 hover:bg-[#0B0D11]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70"
    >
      {/* Element 1: Crisp Tool Name + ONE Frictionless Access Pill */}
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
        <span className="text-[#9CA3AF]/80">{categoryLabel}</span>
        <span className="font-medium text-[#10B981] transition-transform duration-200 group-hover:translate-x-0.5">
          Explore →
        </span>
      </div>
    </AppLink>
  );
}
