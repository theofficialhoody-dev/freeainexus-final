import { ArrowRight, ArrowUpRight, Check, Copy, Pencil } from 'lucide-react';
import {
  forwardRef,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { HumanGoal } from '../data/humanGoals';
import { PromptContextChip, RadarModel, ToolCategory } from '../types/radar';
import {
  getAccessIndicator,
  getOutcomeCategoryLabel,
  PROMPT_PRESET_CHIPS,
} from '../utils/router';

interface ExecutionConsoleProps {
  model: RadarModel;
  activeGoal?: HumanGoal | null;
  allModels?: RadarModel[];
  editablePrompt: string;
  activePreset: PromptContextChip | null;
  isLocking?: boolean;
  onChangePrompt: (value: string) => void;
  onSelectPreset: (preset: PromptContextChip) => void;
  onResetPrompt: () => void;
  onCopyAndLaunch: (model: RadarModel) => void;
  onLaunchStackStep?: (model: RadarModel) => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onShareCard?: (model: RadarModel) => Promise<void> | void;
}

const SLIDE_OFFSET_CLASSES = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
] as const;

function getNaturalModeIndex(category: ToolCategory): number {
  if (category === 'Coding & Agents') return 0;
  if (category === 'Open Source & Dev') return 1;
  if (category === 'Image & Video' || category === 'Music & Audio') return 2;
  return 3;
}

function getWhyItsNumberOne(model: RadarModel): string {
  if (model.id === 'freebuff') {
    return 'Our #1 free pick to start building right away—zero credit card, zero subscription, and full repo support.';
  }
  if (model.noSignup && model.status === 'green') {
    return 'No account or payment card required—just open the page, paste your prompt, and get started for $0.';
  }
  if (model.status === 'green') {
    return 'Verified 100% free with no surprise paywall—one of the strongest zero-cost options available today.';
  }
  return `Reliable free tier (${model.freeReality.toLowerCase()}) with zero credit card needed to start.`;
}

function renderLivingPrompt(
  prompt: string,
  highlightPhrase: string | null
): ReactNode {
  if (!highlightPhrase) return prompt;
  const idx = prompt.toLowerCase().indexOf(highlightPhrase.toLowerCase());
  if (idx === -1) return prompt;

  const before = prompt.slice(0, idx);
  const match = prompt.slice(idx, idx + highlightPhrase.length);
  const after = prompt.slice(idx + highlightPhrase.length);

  return (
    <>
      {before}
      <mark className="inline rounded-md border border-[#10B981]/30 bg-[#10B981]/15 px-1.5 py-0.5 text-[#10B981]">
        {match}
      </mark>
      {after}
    </>
  );
}

export const ExecutionConsole = forwardRef<HTMLDivElement, ExecutionConsoleProps>(
  function ExecutionConsole(
    {
      model,
      activeGoal = null,
      allModels = [],
      editablePrompt,
      activePreset,
      isLocking = false,
      onChangePrompt,
      onSelectPreset,
      onResetPrompt,
      onCopyAndLaunch,
      onLaunchStackStep,
      onCopyText,
    },
    ref
  ) {
    const [copiedPrompt, setCopiedPrompt] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const copyTimerRef = useRef<number | null>(null);

    const launchUrl = model.affiliateUrl || model.url;
    const access = getAccessIndicator(model);
    const outcomeCategory = getOutcomeCategoryLabel(model);
    const whyBest = useMemo(() => getWhyItsNumberOne(model), [model]);

    const resolvedSteps = useMemo(() => {
      if (!activeGoal?.steps || activeGoal.steps.length < 2) return [];
      return activeGoal.steps
        .map((step) => {
          const tool = allModels.find((m) => m.id === step.toolId);
          return tool ? { ...step, tool } : null;
        })
        .filter((item): item is { stepNumber: 1 | 2 | 3; role: string; toolId: string; tool: RadarModel } => Boolean(item));
    }, [activeGoal, allModels]);

    const isMultiToolStack = resolvedSteps.length >= 2;
    const basePrompt = activeGoal?.starterPrompt || model.starterPrompt;

    const activeModeIndex = activePreset
      ? PROMPT_PRESET_CHIPS.indexOf(activePreset)
      : getNaturalModeIndex(model.category);
    const slideOffsetClass =
      SLIDE_OFFSET_CLASSES[activeModeIndex] || 'translate-x-0';

    useEffect(() => {
      setIsEditing(false);
      setCopiedPrompt(false);
    }, [model.id, activeGoal?.id]);

    useEffect(() => {
      if (isEditing) {
        textareaRef.current?.focus();
      }
    }, [isEditing]);

    const handleCopyStarterPrompt = async () => {
      await onCopyText(
        editablePrompt || basePrompt,
        'Starter prompt copied. Ready to paste.'
      );
      setCopiedPrompt(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedPrompt(false);
      }, 1800);
    };

    const editorRows = Math.max(
      2,
      Math.min(6, Math.ceil(((editablePrompt || '').trim().length || 60) / 56))
    );

    const headline = activeGoal ? activeGoal.label : model.name;
    const description = activeGoal ? activeGoal.summary : whyBest;

    return (
      <section
        ref={ref}
        aria-label={`Featured $0 spotlight: ${headline}`}
        className={`relative mx-auto w-full max-w-4xl rounded-3xl border border-t-white/[0.15] bg-[#0B0D11]/25 p-6 backdrop-blur-xl transition-all duration-200 hover:bg-[#0B0D11]/35 sm:p-8 ${
          isLocking
            ? 'border-[#10B981]/50 shadow-[0_24px_72px_rgba(0,0,0,0.45),0_0_40px_-12px_rgba(16,185,129,0.28)]'
            : 'border-white/[0.08] shadow-[0_24px_72px_rgba(0,0,0,0.35)]'
        }`}
      >
        {/* Header: Plain-English title + TOTAL COST stamp for stacks or quiet access meta */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {isMultiToolStack ? (
                <>
                  <span className="font-mono font-semibold tracking-wider text-[#10B981] uppercase">
                    $0 Tool Stack
                  </span>
                  <span aria-hidden="true" className="text-white/20">
                    ·
                  </span>
                  <span className="text-[#9CA3AF]">
                    {resolvedSteps.length}-step workflow
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={`font-medium ${
                      access.isUnlimited ? 'text-[#10B981]' : 'text-amber-300'
                    }`}
                  >
                    {access.label}
                  </span>
                  <span aria-hidden="true" className="text-white/20">
                    ·
                  </span>
                  <span className="text-[#9CA3AF]">
                    {activeGoal ? `Quick start · ${model.name}` : outcomeCategory}
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white break-words sm:text-3xl">
              {headline}
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D1D5DB] sm:text-[15px]">
              {description}
            </p>
          </div>

          {isMultiToolStack && (
            <span className="inline-flex shrink-0 items-center self-start rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase whitespace-nowrap">
              TOTAL COST: $0.00
            </span>
          )}
        </div>

        {/* Sleek 2-to-3 Step $0 Tool Chain (shown only for ambitious builder/creative goals) */}
        {isMultiToolStack && (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
            {resolvedSteps.map((step, index) => {
              const stepUrl = step.tool.affiliateUrl || step.tool.url;
              const isLast = index === resolvedSteps.length - 1;
              return (
                <div
                  key={`${activeGoal?.id}-${step.tool.id}`}
                  className="relative flex"
                >
                  <div className="flex h-full w-full flex-col justify-between gap-2.5 rounded-2xl border border-white/10 border-t-white/[0.15] bg-[#0B0D11]/30 p-3.5 backdrop-blur-md transition-all hover:border-[#10B981]/40 hover:bg-[#0B0D11]/45">
                    <div>
                      <span className="font-mono text-[10.5px] font-medium tracking-wider text-[#10B981] uppercase">
                        Step {index + 1} · {step.role}
                      </span>
                      <div className="mt-1 font-display text-sm font-bold leading-snug text-white">
                        {step.tool.name}
                      </div>
                    </div>

                    <a
                      href={stepUrl}
                      target="_blank"
                      rel={
                        step.tool.affiliateUrl
                          ? 'noopener noreferrer sponsored'
                          : 'noopener noreferrer'
                      }
                      onClick={() => onLaunchStackStep?.(step.tool)}
                      aria-label={`Open Step ${index + 1}: ${step.tool.name} free in new tab`}
                      className="inline-flex w-fit items-center gap-1 font-mono text-[11px] font-medium text-[#CBD5E1] transition-colors hover:text-[#10B981]"
                    >
                      <span>Open {step.tool.name}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>

                  {!isLast && (
                    <ArrowRight
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -right-[17px] hidden h-3.5 w-3.5 -translate-y-1/2 text-[#10B981]/70 md:block"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Starter Prompt Canvas — calm, readable, click to edit */}
        <div className="mt-6 border-t border-white/[0.07] pt-5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9CA3AF]">
              Try this starter prompt
            </span>

            <div className="flex items-center gap-3">
              {(activePreset !== null || editablePrompt !== basePrompt) && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    onResetPrompt();
                  }}
                  className="text-xs text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
                >
                  Reset
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </button>
            </div>
          </div>

          {isEditing ? (
            <>
              <label htmlFor={`console-prompt-${model.id}`} className="sr-only">
                Edit starter prompt for {model.name}
              </label>
              <textarea
                ref={textareaRef}
                id={`console-prompt-${model.id}`}
                rows={editorRows}
                value={editablePrompt}
                onChange={(e) => onChangePrompt(e.target.value)}
                onBlur={() => setIsEditing(false)}
                className="w-full resize-none whitespace-pre-wrap break-words rounded-2xl border border-[#10B981]/40 bg-[#0B0D11]/45 p-4 font-sans text-base leading-relaxed text-white backdrop-blur-md focus:outline-none sm:text-[17px]"
              />
            </>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsEditing(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsEditing(true);
                }
              }}
              aria-label={`Starter prompt for ${headline}. Click to edit.`}
              className="cursor-text whitespace-pre-wrap break-words rounded-2xl border border-white/[0.08] border-t-white/[0.14] bg-[#0B0D11]/30 p-4 font-sans text-base leading-relaxed text-white/95 backdrop-blur-md transition-all hover:border-[#10B981]/40 hover:bg-[#0B0D11]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:text-[17px]"
            >
              {renderLivingPrompt(editablePrompt, activePreset)}
            </div>
          )}

          {/* Subtle mode switcher */}
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Prompt style"
              className="relative grid w-full grid-cols-4 items-center rounded-xl border border-white/[0.08] bg-[#0B0D11]/35 p-1 backdrop-blur-md sm:w-auto sm:min-w-[320px]"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-lg bg-white/[0.09] transition-transform duration-200 ease-out ${slideOffsetClass}`}
              />
              {PROMPT_PRESET_CHIPS.map((preset, idx) => {
                const isActive = idx === activeModeIndex;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={activePreset === preset}
                    onClick={() => {
                      setIsEditing(false);
                      onSelectPreset(preset);
                    }}
                    className={`relative z-10 h-8 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isActive
                        ? 'text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            {/* Strictly two crisp primary actions */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:shrink-0">
              <button
                type="button"
                onClick={handleCopyStarterPrompt}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap sm:min-h-[42px]"
              >
                {copiedPrompt ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <span className="text-[#10B981]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                    <span>Copy Starter Prompt</span>
                  </>
                )}
              </button>

              <a
                href={launchUrl}
                target="_blank"
                rel={
                  model.affiliateUrl
                    ? 'noopener noreferrer sponsored'
                    : 'noopener noreferrer'
                }
                onClick={() => onCopyAndLaunch(model)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 font-display text-sm font-semibold text-[#06080B] shadow-[0_0_28px_-6px_rgba(16,185,129,0.55)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap sm:min-h-[42px]"
              >
                <span>
                  {isMultiToolStack ? 'Launch Step 1' : 'Open Free Tool'}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }
);
