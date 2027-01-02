import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import {
  DynamicLoadout,
  buildStepMicroPrompt,
  parsePromptTokens,
  resolveCustomizedPrompt,
} from '../utils/loadoutBuilder';
import { triggerHaptic } from '../utils/motion';
import { buildPromptLaunchUrl } from '../utils/promptLinks';

interface LoadoutCardProps {
  loadout: DynamicLoadout;
  cardRef?: RefObject<HTMLDivElement | null>;
  isStackSaved: boolean;
  onShuffleAgain: () => void;
  onClose: () => void;
  onSwapStep: (stepIndex: number) => void;
  onCopyPrompt: (text: string, customToast?: string) => Promise<void>;
  onShareLoadout: (toolIds: string[]) => Promise<void>;
  onToggleSaveStack: () => void;
  onLaunchTool: (model: RadarModel) => void;
}

export function LoadoutCard({
  loadout,
  cardRef,
  isStackSaved,
  onShuffleAgain,
  onClose,
  onSwapStep,
  onCopyPrompt,
  onShareLoadout,
  onToggleSaveStack,
  onLaunchTool,
}: LoadoutCardProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [copiedStepIdx, setCopiedStepIdx] = useState<number | null>(null);
  const [copiedPrimary, setCopiedPrimary] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [placeholderValues, setPlaceholderValues] = useState<
    Record<string, string>
  >({});

  const stepCopyTimerRef = useRef<number | null>(null);
  const primaryCopyTimerRef = useRef<number | null>(null);
  const shareCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCompletedSteps(new Set());
    setCopiedStepIdx(null);
    setCopiedPrimary(false);
    setCopiedShareLink(false);
    setPlaceholderValues({});
  }, [loadout.id]);

  useEffect(() => {
    return () => {
      if (stepCopyTimerRef.current) window.clearTimeout(stepCopyTimerRef.current);
      if (primaryCopyTimerRef.current) {
        window.clearTimeout(primaryCopyTimerRef.current);
      }
      if (shareCopyTimerRef.current) {
        window.clearTimeout(shareCopyTimerRef.current);
      }
    };
  }, []);

  const promptTokens = useMemo(
    () => parsePromptTokens(loadout.starterPrompt),
    [loadout.starterPrompt]
  );

  const customizedPrompt = useMemo(
    () => resolveCustomizedPrompt(loadout.starterPrompt, placeholderValues),
    [loadout.starterPrompt, placeholderValues]
  );

  const handleCopyPrimary = async () => {
    triggerHaptic();
    await onCopyPrompt(
      customizedPrompt,
      `Copied — paste into Step 1 (${loadout.steps[0]?.model.name || 'tool'}).`
    );
    setCopiedPrimary(true);
    if (primaryCopyTimerRef.current) {
      window.clearTimeout(primaryCopyTimerRef.current);
    }
    primaryCopyTimerRef.current = window.setTimeout(() => {
      setCopiedPrimary(false);
    }, 2200);
  };

  const handleShareClick = async () => {
    const ids = loadout.steps.map((step) => step.model.id);
    await onShareLoadout(ids);
    setCopiedShareLink(true);
    if (shareCopyTimerRef.current) {
      window.clearTimeout(shareCopyTimerRef.current);
    }
    shareCopyTimerRef.current = window.setTimeout(() => {
      setCopiedShareLink(false);
    }, 2200);
  };

  const handleStepExecute = async (
    stepIdx: number,
    role: string,
    model: RadarModel
  ) => {
    const microPrompt = buildStepMicroPrompt(
      loadout.label,
      role,
      stepIdx + 1,
      customizedPrompt
    );
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      next.add(stepIdx);
      return next;
    });
    setCopiedStepIdx(stepIdx);
    onLaunchTool(model);
    await onCopyPrompt(
      microPrompt,
      `Prompt copied for Step ${stepIdx + 1}: ${model.name}.`
    );
    if (stepCopyTimerRef.current) {
      window.clearTimeout(stepCopyTimerRef.current);
    }
    stepCopyTimerRef.current = window.setTimeout(() => {
      setCopiedStepIdx((curr) => (curr === stepIdx ? null : curr));
    }, 2000);
  };

  const badgeLabel =
    loadout.source === 'daily'
      ? "⚡ Today's $0 Loadout"
      : loadout.source === 'shared'
        ? 'Shared $0 Stack'
        : loadout.source === 'shuffle'
          ? '$0 Stack'
          : 'Live Loadout';

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label={`${loadout.label} AI loadout`}
      className="loadout-card-enter relative mx-auto mt-3.5 max-w-2xl rounded-[24px] border border-white/[0.08] border-t border-t-white/15 bg-[#0F1412]/80 px-4 py-4 text-left shadow-[0_24px_64px_-16px_rgba(0,0,0,0.82),0_18px_48px_-24px_rgba(16,185,129,0.28)] backdrop-blur-xl will-change-transform sm:mt-4 sm:px-6 sm:py-5"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium tracking-tight text-emerald-300/95">
              {badgeLabel}
            </span>
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span className="text-[11px] tabular-nums text-[#8A9892]">
              {loadout.steps.length}{' '}
              {loadout.steps.length === 1 ? 'step' : 'steps'}
            </span>
          </div>
          <h2 className="mt-0.5 truncate font-display text-[17px] font-semibold tracking-[-0.02em] text-[#F4F7F5] sm:text-[19px]">
            {loadout.label}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onShuffleAgain}
            aria-label="Shuffle another $0 stack"
            title="Shuffle Again"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#9BA8A2] transition-all duration-200 hover:bg-white/[0.08] hover:text-emerald-300 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close loadout card"
            title="Close"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#9BA8A2] transition-colors duration-200 hover:bg-white/[0.08] hover:text-[#F4F7F5] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Borderless 3-Step Horizontal Rows with Glowing Vertical Emerald Track */}
      <ol className="relative divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {/* Continuous vertical emerald progress track */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[11px] top-6 bottom-6 w-[1.5px] bg-gradient-to-b from-emerald-400/75 via-emerald-400/35 to-emerald-400/15"
        />

        {loadout.steps.map((step, idx) => {
          const isDone = completedSteps.has(idx);
          const isCopiedNow = copiedStepIdx === idx;
          const stepLaunch = buildPromptLaunchUrl(step.model, customizedPrompt);
          const stepHref = stepLaunch.prefilled
            ? stepLaunch.url
            : step.model.affiliateUrl || step.model.url;

          return (
            <li
              key={`${loadout.id}-step-${idx}-${step.model.id}`}
              className="relative flex items-center gap-3 py-2.5 sm:py-3"
            >
              {/* Circular step node on the track */}
              <span
                aria-hidden="true"
                className={`relative z-10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isDone
                    ? 'bg-[#10B981] text-[#050807] shadow-[0_0_14px_rgba(16,185,129,0.55)]'
                    : 'border border-emerald-400/45 bg-[#0C1210] text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                }`}
              >
                {isDone ? (
                  <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                ) : (
                  step.stepNumber
                )}
              </span>

              {/* Borderless clickable row (copies micro-prompt & opens tool) */}
              <a
                href={stepHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleStepExecute(idx, step.role, step.model)}
                className="group/row flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-display text-[14.5px] font-semibold tracking-[-0.015em] text-[#F4F7F5] transition-colors group-hover/row:text-emerald-200">
                      {step.model.name}
                    </span>
                    <ArrowUpRight
                      className="hidden h-3.5 w-3.5 shrink-0 text-[#8A9892]/60 transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-emerald-300 sm:inline-block"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="truncate text-[12px] text-[#8A9892]">
                    {step.role}
                  </p>
                </div>

                {/* Explicit auto-copy confirmation badge next to Swap */}
                <span
                  className={`optical-pill optical-trim inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10.5px] font-medium whitespace-nowrap transition-all duration-200 ${
                    isCopiedNow
                      ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.6)]'
                      : 'border-white/[0.09] bg-white/[0.03] text-[#9BA8A2] group-hover/row:border-emerald-400/35 group-hover/row:bg-emerald-500/[0.1] group-hover/row:text-emerald-200'
                  }`}
                >
                  {isCopiedNow ? '✓ Prompt Copied' : 'Copy & Open ↗'}
                </span>
              </a>

              {/* Subtle per-step Swap button */}
              <button
                type="button"
                onClick={() => onSwapStep(idx)}
                aria-label={`Swap ${step.model.name} for another free tool`}
                title="Swap Tool"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8A9892] transition-all duration-200 hover:bg-white/[0.08] hover:text-emerald-300 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>

      {/* Full Un-Truncated Starter Prompt with Live-Editable Inline [Bracketed] Chips */}
      <div className="border-t border-white/[0.06] pt-3">
        <p className="text-[12.5px] leading-[1.85] text-[#CBD5D0]">
          {promptTokens.map((tok, i) => {
            if (tok.kind === 'text') {
              return <span key={`txt-${i}`}>{tok.value}</span>;
            }
            const customValue = placeholderValues[tok.key] ?? '';
            const hasValue = customValue.trim().length > 0;
            const fallbackSize = Math.max(
              10,
              Math.min(34, (customValue.length || tok.fallbackLabel.length + 2) + 1)
            );

            return (
              <input
                key={`chip-${loadout.id}-${tok.key}-${i}`}
                type="text"
                value={customValue}
                placeholder={tok.raw}
                size={fallbackSize}
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) =>
                  setPlaceholderValues((prev) => ({
                    ...prev,
                    [tok.key]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                aria-label={`Customize ${tok.fallbackLabel}`}
                title={`Edit ${tok.fallbackLabel}`}
                className={`auto-size-input mx-0.5 my-0.5 inline-block h-[24px] cursor-text rounded-md border px-2 py-0 align-baseline text-[12px] font-medium leading-[22px] transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#10B981]/60 ${
                  hasValue
                    ? 'border-emerald-400/55 bg-emerald-500/22 text-emerald-50 shadow-[0_0_12px_-6px_rgba(16,185,129,0.65)]'
                    : 'border-emerald-400/30 bg-emerald-500/14 text-emerald-200 placeholder:text-emerald-300/90 hover:border-emerald-400/50 hover:bg-emerald-500/22'
                }`}
              />
            );
          })}
        </p>
      </div>

      {/* Bottom Action Bar: Primary Copy CTA + Share + Save Loadout */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={handleCopyPrimary}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_-8px_rgba(16,185,129,0.55)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:h-11 sm:flex-1"
        >
          {copiedPrimary ? (
            <span>✓ Copied — Paste into Step 1</span>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copy Starter Prompt</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <button
            type="button"
            onClick={handleShareClick}
            className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-11 ${
              copiedShareLink
                ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-200'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-emerald-400/40 hover:bg-white/[0.08] hover:text-[#F4F7F5]'
            }`}
          >
            {copiedShareLink ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>✓ Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-pressed={isStackSaved}
            onClick={onToggleSaveStack}
            className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-11 ${
              isStackSaved
                ? 'border-amber-400/40 bg-amber-400/14 text-amber-200 hover:bg-amber-400/20'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-white/20 hover:bg-white/[0.08] hover:text-[#F4F7F5]'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 shrink-0 ${
                isStackSaved ? 'fill-amber-300 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isStackSaved ? 'Saved' : 'Save Loadout'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
