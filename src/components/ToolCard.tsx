import { ArrowUpRight, Check, ChevronDown, Copy, Share2 } from 'lucide-react';
import { KeyboardEvent, useState } from 'react';
import { RadarModel } from '../types/radar';
import { getSetupBadge, getUseCaseTag, isWebReady } from '../utils/router';

interface ToolCardProps {
  model: RadarModel;
  isTopMatch?: boolean;
  accentEmeraldBorder?: boolean;
  onCopyText: (text: string) => Promise<void> | void;
  onShareCard: (model: RadarModel) => Promise<void> | void;
}

export function ToolCard({
  model,
  isTopMatch = false,
  accentEmeraldBorder = false,
  onCopyText,
  onShareCard,
}: ToolCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copiedSurface, setCopiedSurface] = useState(false);
  const [copiedDrawerField, setCopiedDrawerField] = useState<
    'prompt' | 'setup' | 'share' | null
  >(null);

  const isLiveFast = model.status === 'green';
  const isCopySetup = model.actionType === 'copy-setup';
  const launchUrl = model.affiliateUrl || model.url;

  const handleSurfaceCopy = async () => {
    const textToCopy = isCopySetup ? model.setupSnippet : model.starterPrompt;
    await onCopyText(textToCopy);
    setCopiedSurface(true);
    window.setTimeout(() => setCopiedSurface(false), 1800);
  };

  const handleDrawerCopy = async (
    field: 'prompt' | 'setup' | 'share'
  ) => {
    if (field === 'prompt') {
      await onCopyText(model.starterPrompt);
    } else if (field === 'setup') {
      await onCopyText(model.setupSnippet);
    } else {
      await onShareCard(model);
    }
    setCopiedDrawerField(field);
    window.setTimeout(() => setCopiedDrawerField(null), 1800);
  };

  const handleBodyKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setExpanded((prev) => !prev);
    }
  };

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-xl border p-5 backdrop-blur-md transition-colors duration-150 ${
        isTopMatch
          ? 'border-[#10B981]/60 bg-[#11161D]'
          : 'border-[#1F2937] bg-white/[0.025] hover:border-[#374151] hover:bg-white/[0.04]'
      } ${accentEmeraldBorder ? 'border-l-2 border-l-[#10B981]' : ''}`}
    >
      {/* Interactive Surface Body (Tap-to-Expand S-Pen Drawer) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={handleBodyKeyDown}
        className="cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
      >
        {/* 1. Tool/Model Name + small live green/yellow status dot */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="font-display text-base sm:text-lg font-semibold leading-snug tracking-tight text-white">
              {model.name}
            </h3>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-[#9CA3AF]/60 transition-transform duration-150 ${
                expanded ? 'rotate-180 text-[#10B981]' : ''
              }`}
              aria-hidden="true"
            />
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs whitespace-nowrap">
            <span
              className="relative flex h-2 w-2 items-center justify-center"
              aria-hidden="true"
            >
              <span
                className={`status-ping absolute inline-flex h-full w-full rounded-full ${
                  isLiveFast ? 'bg-[#10B981]' : 'bg-amber-400'
                }`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isLiveFast ? 'bg-[#10B981]' : 'bg-amber-400'
                }`}
              />
            </span>
            <span className={isLiveFast ? 'text-[#10B981]' : 'text-amber-400'}>
              {model.statusText}
            </span>
          </span>
        </div>

        {/* 2. Plain-English Purpose tagline */}
        <p className="mt-2.5 line-clamp-2 text-xs text-[#9CA3AF]">
          {model.purpose}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-[#9CA3AF]">
            {getUseCaseTag(model)}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
              isWebReady(model)
                ? 'border-[#10B981]/30 bg-[#10B981]/[0.07] text-[#10B981]'
                : 'border-white/10 bg-white/[0.04] text-[#9CA3AF]'
            }`}
          >
            {getSetupBadge(model)}
          </span>
        </div>

        {/* 3. Honest "Free Tier Reality" pill badge */}
        <div className="mt-4">
          <span
            className={`inline-flex max-w-full items-center rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums ${
              isLiveFast
                ? 'border-[#10B981]/30 bg-[#10B981]/[0.07] text-[#10B981]'
                : 'border-amber-400/25 bg-amber-400/[0.06] text-amber-300'
            }`}
          >
            <span className="truncate">{model.freeReality}</span>
          </span>
        </div>
      </div>

      {/* Tap-to-Expand "S-Pen" Power-User Drawer */}
      {expanded && (
        <div className="mt-4 space-y-3 border-t border-[#1F2937] pt-4 text-left">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium text-[#9CA3AF]">
                Starter Prompt
              </span>
              <button
                type="button"
                onClick={() => handleDrawerCopy('prompt')}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-[#10B981] transition-colors hover:bg-[#10B981]/10"
              >
                {copiedDrawerField === 'prompt' ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>
            </div>
            <p className="rounded-lg border border-[#1F2937] bg-[#07090D] p-2.5 font-mono text-[11px] leading-relaxed text-white/90">
              {model.starterPrompt}
            </p>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium text-[#9CA3AF]">
                Setup Snippet
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDrawerCopy('share')}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <Share2 className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {copiedDrawerField === 'share' ? 'Shared' : 'Share Status'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDrawerCopy('setup')}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-[#10B981] transition-colors hover:bg-[#10B981]/10"
                >
                  {copiedDrawerField === 'setup' ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy Setup</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[#1F2937] bg-[#07090D] p-2.5 font-mono text-[11px] leading-relaxed text-[#10B981]">
              {model.setupSnippet}
            </pre>
          </div>
        </div>
      )}

      {/* 4. Strictly Two Crisp Surface Buttons */}
      <div className="mt-5 flex items-center gap-2.5 pt-1">
        <a
          href={launchUrl}
          target="_blank"
          rel={
            model.affiliateUrl
              ? 'noopener noreferrer sponsored'
              : 'noopener noreferrer'
          }
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0D11] transition-colors duration-150 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
        >
          <span>Use Free</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={handleSurfaceCopy}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1F2937] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-150 hover:border-[#374151] hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
        >
          {copiedSurface ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span className="text-[#10B981]">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
              <span>{isCopySetup ? 'Copy Setup' : 'Copy Prompt'}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
