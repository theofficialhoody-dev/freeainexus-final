import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import {
  DynamicLoadout,
  buildStepMicroPrompt,
  parsePromptTokens,
  resolveCustomizedPrompt,
} from '../utils/loadoutBuilder';
import { buildPromptLaunchUrl } from '../utils/promptLinks';

interface LoadoutCardProps {
  loadout: DynamicLoadout;
  isStackSaved: boolean;
  onShuffleAgain: () => void;
  onClose: () => void;
  onSwapStep: (stepIndex: number) => void;
  onCopyPrompt: (text: string, customToast?: string) => Promise<void>;
  onToggleSaveStack: () => void;
  onLaunchTool: (model: RadarModel) => void;
}

export function LoadoutCard({
  loadout,
  isStackSaved,
  onShuffleAgain,
  onClose,
  onSwapStep,
  onCopyPrompt,
  onToggleSaveStack,
  onLaunchTool,
}: LoadoutCardProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [copiedStepIdx, setCopiedStepIdx] = useState<number | null>(null);
  const [copiedPrimary, setCopiedPrimary] = useState(false);
  const [placeholderValues, setPlaceholderValues] = useState<
    Record<string, string>
  >({});
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const editInputRef = useRef<HTMLInputElement>(null);
  const stepCopyTimerRef = useRef<number | null>(null);
  const primaryCopyTimerRef = useRef<number | null>(null);

  // Reset per-card execution state when switching to a brand new goal/stack
  useEffect(() => {
    setCompletedSteps(new Set());
    setCopiedStepIdx(null);
    setCopiedPrimary(false);
    setPlaceholderValues({});
    setEditingKey(null);
  }, [loadout.id]);

  useEffect(() => {
    if (editingKey) {
      editInputRef.current?.focus();
    }
  }, [editingKey]);

  useEffect(() => {
    return () => {
      if (stepCopyTimerRef.current) window.clearTimeout(stepCopyTimerRef.current);
      if (primaryCopyTimerRef.current) {
        window.clearTimeout(primaryCopyTimerRef.current);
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

  const primaryLaunchLink = useMemo(() => {
    for (const step of loadout.steps) {
      const link = buildPromptLaunchUrl(step.model, customizedPrompt);
      if (link.prefilled) {
        return { model: step.model, url: link.url };
      }
    }
    return null;
  }, [loadout.steps, customizedPrompt]);

  const handleCopyPrimary = async () => {
    await onCopyPrompt(
      customizedPrompt,
      `Copied prompt — paste into Step 1 (${loadout.steps[0]?.model.name || 'tool'}).`
    );
    setCopiedPrimary(true);
    if (primaryCopyTimerRef.current) {
      window.clearTimeout(primaryCopyTimerRef.current);
    }
    primaryCopyTimerRef.current = window.setTimeout(() => {
      setCopiedPrimary(false);
    }, 2400);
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

  return (
    <div
      role="region"
      aria-label={`${loadout.label} AI loadout`}
      className="relative mt-5 rounded-2xl border border-white/[0.1] bg-[#0B0F0E]/82 p-5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_24px_64px_-16px_rgba(0,0,0,0.72)] backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-6"
    >
      {/* Card Header: Title + Shuffle Again + Close × */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wide text-emerald-300/90">
            {loadout.source === 'shuffle'
              ? 'Shuffled $0 Stack'
              : 'Live $0 Loadout'}
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold leading-snug tracking-tight text-white sm:text-xl">
            {loadout.label}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF] sm:text-[13px]">
            {loadout.summary}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onShuffleAgain}
            aria-label="Shuffle another $0 stack"
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#CBD5E1] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-emerald-400/40 hover:bg-emerald-500/10 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">Shuffle Again</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close loadout card"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#9CA3AF] transition-colors duration-200 hover:bg-white/[0.08] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3-Step Interactive Execution Pipeline */}
      <ol className="relative mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3 md:gap-4">
        {loadout.steps.map((step, idx) => {
          const isLast = idx === loadout.steps.length - 1;
          const isDone = completedSteps.has(idx);
          const isCopiedNow = copiedStepIdx === idx;
          const stepLaunch = buildPromptLaunchUrl(step.model, customizedPrompt);
          const stepHref = stepLaunch.prefilled
            ? stepLaunch.url
            : step.model.affiliateUrl || step.model.url;

          return (
            <li
              key={`${loadout.id}-step-${idx}-${step.model.id}`}
              className="relative flex items-stretch gap-3 md:flex-col md:gap-2.5"
            >
              {/* Subtle glowing connector line between numbered badges */}
              {!isLast && (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-9 bottom-[-14px] w-px transition-opacity duration-300 md:hidden ${
                      isDone
                        ? 'bg-emerald-400/75 opacity-100'
                        : 'bg-gradient-to-b from-emerald-400/45 to-emerald-400/10 opacity-80'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`hidden h-px transition-opacity duration-300 md:absolute md:left-9 md:right-[-12px] md:top-[13px] md:block ${
                      isDone
                        ? 'bg-emerald-400/75 opacity-100'
                        : 'bg-gradient-to-r from-emerald-400/45 to-emerald-400/10 opacity-80'
                    }`}
                  />
                </>
              )}

              {/* Step badge (turns into emerald check when executed) */}
              <div className="flex shrink-0 items-start pt-2 md:pt-0">
                <span
                  aria-hidden="true"
                  className={`relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isDone
                      ? 'border-emerald-300 bg-[#10B981] text-[#05080B] shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                      : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.22)]'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
                  ) : (
                    step.stepNumber
                  )}
                </span>
              </div>

              {/* Interactive execution node + per-step Swap Tool ↻ */}
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-emerald-400/35 hover:bg-white/[0.045]">
                <a
                  href={stepHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleStepExecute(idx, step.role, step.model)}
                  className="group/node min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  <div className="flex items-center gap-1">
                    <span className="truncate font-display text-[14px] font-semibold text-white transition-colors duration-200 group-hover/node:text-emerald-200">
                      {step.model.name}
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]/60 transition-transform duration-200 group-hover/node:translate-x-0.5 group-hover/node:-translate-y-0.5 group-hover/node:text-emerald-300"
                      aria-hidden="true"
                    />
                  </div>
                  <p
                    className={`mt-0.5 truncate text-[11.5px] transition-colors duration-200 ${
                      isCopiedNow ? 'font-medium text-emerald-300' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {isCopiedNow ? '✓ Prompt Copied' : step.role}
                  </p>
                </a>

                <button
                  type="button"
                  onClick={() => onSwapStep(idx)}
                  aria-label={`Swap ${step.model.name} for another free tool`}
                  title="Swap Tool"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white/[0.08] hover:text-emerald-300 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Starter Prompt Preview with Tappable Inline Placeholder Chips */}
      <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#070A09]/70 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2 pb-2">
          <span className="text-[11px] font-medium text-[#9CA3AF]">
            Starter prompt · tap highlighted fields to customize
          </span>
          <span className="hidden font-mono text-[10.5px] tabular-nums text-emerald-300/75 sm:inline">
            Step 1 → 3 ready
          </span>
        </div>

        <p className="text-[13px] leading-relaxed text-[#E5E7EB]/92">
          {promptTokens.map((tok, i) => {
            if (tok.kind === 'text') {
              return <span key={`txt-${i}`}>{tok.value}</span>;
            }
            const customValue = placeholderValues[tok.key];
            const isEditing = editingKey === tok.key;

            if (isEditing) {
              return (
                <input
                  key={`edit-${tok.key}`}
                  ref={editInputRef}
                  type="text"
                  value={customValue ?? ''}
                  placeholder={tok.fallbackLabel}
                  onChange={(e) =>
                    setPlaceholderValues((prev) => ({
                      ...prev,
                      [tok.key]: e.target.value,
                    }))
                  }
                  onBlur={() => setEditingKey(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      e.preventDefault();
                      setEditingKey(null);
                    }
                  }}
                  aria-label={`Customize ${tok.fallbackLabel}`}
                  className="mx-0.5 inline-block w-36 rounded-md border border-emerald-400/60 bg-emerald-500/15 px-1.5 py-0.5 text-[12.5px] font-medium text-emerald-100 placeholder:text-emerald-300/55 focus:outline-none sm:w-44"
                />
              );
            }

            return (
              <button
                key={`chip-${tok.key}-${i}`}
                type="button"
                onClick={() => setEditingKey(tok.key)}
                title={`Tap to edit ${tok.fallbackLabel}`}
                className={`mx-0.5 inline cursor-pointer rounded-md border px-1.5 py-0.5 text-[12px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  customValue?.trim()
                    ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-100'
                    : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 hover:border-emerald-300/60 hover:bg-emerald-500/22'
                }`}
              >
                {customValue?.trim() ? customValue.trim() : tok.raw}
              </button>
            );
          })}
        </p>
      </div>

      {/* Primary/Secondary Action Hierarchy */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleCopyPrimary}
          className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[#05080B] shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_10px_28px_-8px_rgba(16,185,129,0.5)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F0E] sm:flex-none"
        >
          {copiedPrimary ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>✓ Copied — Paste into Step 1</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copy Starter Prompt</span>
            </>
          )}
        </button>

        <button
          type="button"
          aria-pressed={isStackSaved}
          onClick={onToggleSaveStack}
          className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
            isStackSaved
              ? 'border-amber-400/40 bg-amber-400/12 text-amber-200 hover:bg-amber-400/20'
              : 'border-white/15 bg-transparent text-[#E5E7EB] hover:border-white/25 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 shrink-0 ${
              isStackSaved ? 'fill-amber-300 text-amber-300' : ''
            }`}
            aria-hidden="true"
          />
          <span>{isStackSaved ? 'Saved' : 'Save Stack'}</span>
        </button>

        {primaryLaunchLink && (
          <a
            href={primaryLaunchLink.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onLaunchTool(primaryLaunchLink.model)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap text-emerald-300/90 transition-colors hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:ml-auto"
          >
            <span>Open {primaryLaunchLink.model.name}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
