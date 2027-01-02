import {
  ArrowUpRight,
  Bookmark,
  Braces,
  Check,
  Code2,
  Copy,
  Image,
  MessageSquare,
  Music,
  RefreshCw,
  Share2,
  Sparkles,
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
import { HelmCompanion, HelmGuideStage } from './HelmCompanion';

function getToolDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function StepFavicon({ model }: { model: RadarModel }) {
  const [failed, setFailed] = useState(false);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;

  useEffect(() => {
    setFailed(false);
  }, [model.id]);

  if (faviconUrl && !failed) {
    return (
      <img
        src={faviconUrl}
        alt=""
        width={22}
        height={22}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-[18px] w-[18px] rounded-[4px] object-contain"
      />
    );
  }

  switch (model.category) {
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

function stripDebugStackSuffix(prompt: string): string {
  return prompt.replace(/\s*\(Stack:[^)]+\)\.?[\s\n]*$/i, '').trim();
}

const STEP_STAGGER_CLASSES = [
  '[animation-delay:0ms]',
  '[animation-delay:45ms]',
  '[animation-delay:90ms]',
] as const;

interface LoadoutCardProps {
  loadout: DynamicLoadout;
  cardRef?: RefObject<HTMLDivElement | null>;
  isStackSaved: boolean;
  helmMood?: 'idle' | 'scanning' | 'happy';
  helmStatusText?: string;
  forgeNonce?: number;
  showNoSignupPrompt?: boolean;
  onFilterNoSignup?: () => void;
  onOpenHelm?: () => void;
  onShuffleAgain: () => void;
  onClose: () => void;
  onSwapStep: (stepIndex: number) => void;
  onCopyPrompt: (text: string, customToast?: string) => Promise<void>;
  onShareLoadout: (toolIds: string[]) => Promise<void>;
  onCopyAgentJson?: () => Promise<void>;
  onToggleSaveStack: () => void;
  onLaunchTool: (model: RadarModel) => void;
}

export function LoadoutCard({
  loadout,
  cardRef,
  isStackSaved,
  helmMood = 'idle',
  helmStatusText,
  forgeNonce = 0,
  showNoSignupPrompt = false,
  onFilterNoSignup,
  onOpenHelm,
  onShuffleAgain,
  onSwapStep,
  onCopyPrompt,
  onShareLoadout,
  onCopyAgentJson,
  onToggleSaveStack,
  onLaunchTool,
}: LoadoutCardProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [copiedStepIdx, setCopiedStepIdx] = useState<number | null>(null);
  const [launchedPrefilledIdx, setLaunchedPrefilledIdx] = useState<number | null>(null);
  const [copiedPrimary, setCopiedPrimary] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedAgentJson, setCopiedAgentJson] = useState(false);
  const [placeholderValues, setPlaceholderValues] = useState<
    Record<string, string>
  >({});
  const [guideStage, setGuideStage] = useState<HelmGuideStage>('prompt');
  const [swoopNonce, setSwoopNonce] = useState(0);

  const stepCopyTimerRef = useRef<number | null>(null);
  const primaryCopyTimerRef = useRef<number | null>(null);
  const shareCopyTimerRef = useRef<number | null>(null);
  const jsonCopyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCompletedSteps(new Set());
    setCopiedStepIdx(null);
    setLaunchedPrefilledIdx(null);
    setCopiedPrimary(false);
    setCopiedShareLink(false);
    setCopiedAgentJson(false);
    setPlaceholderValues({});
    setGuideStage('prompt');
  }, [loadout.id]);

  useEffect(() => {
    if (forgeNonce > 0) {
      setGuideStage('prompt');
      setSwoopNonce((prev) => prev + 1);
    }
  }, [forgeNonce]);

  useEffect(() => {
    return () => {
      if (stepCopyTimerRef.current) window.clearTimeout(stepCopyTimerRef.current);
      if (primaryCopyTimerRef.current) {
        window.clearTimeout(primaryCopyTimerRef.current);
      }
      if (shareCopyTimerRef.current) {
        window.clearTimeout(shareCopyTimerRef.current);
      }
      if (jsonCopyTimerRef.current) {
        window.clearTimeout(jsonCopyTimerRef.current);
      }
    };
  }, []);

  const cleanStarterPrompt = useMemo(
    () => stripDebugStackSuffix(loadout.starterPrompt),
    [loadout.starterPrompt]
  );

  const promptTokens = useMemo(
    () => parsePromptTokens(cleanStarterPrompt),
    [cleanStarterPrompt]
  );

  const customizedPrompt = useMemo(
    () => resolveCustomizedPrompt(cleanStarterPrompt, placeholderValues),
    [cleanStarterPrompt, placeholderValues]
  );

  const handleCopyPrimary = async () => {
    triggerHaptic();
    await onCopyPrompt(
      customizedPrompt,
      `Copied — paste into Step 1 (${loadout.steps[0]?.model.name || 'tool'}).`
    );
    setCopiedPrimary(true);
    setGuideStage((curr) => (curr === 'prompt' ? 'step1' : curr));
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

  const handleAgentJsonClick = async () => {
    if (!onCopyAgentJson) return;
    triggerHaptic();
    await onCopyAgentJson();
    setCopiedAgentJson(true);
    if (jsonCopyTimerRef.current) {
      window.clearTimeout(jsonCopyTimerRef.current);
    }
    jsonCopyTimerRef.current = window.setTimeout(() => {
      setCopiedAgentJson(false);
    }, 2200);
  };

  const handleStepExecute = async (
    stepIdx: number,
    role: string,
    model: RadarModel,
    prefilled: boolean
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
    setLaunchedPrefilledIdx(prefilled ? stepIdx : null);
    setGuideStage((curr) => {
      if (curr === 'quiet') return 'quiet';
      if (stepIdx === 0) return 'step2';
      if (stepIdx === 1) return 'step3';
      return curr;
    });
    onLaunchTool(model);
    await onCopyPrompt(
      prefilled ? customizedPrompt : microPrompt,
      prefilled
        ? `Launched ${model.name} with prompt pre-filled.`
        : `Prompt copied for Step ${stepIdx + 1}: ${model.name}.`
    );
    if (stepCopyTimerRef.current) {
      window.clearTimeout(stepCopyTimerRef.current);
    }
    stepCopyTimerRef.current = window.setTimeout(() => {
      setCopiedStepIdx((curr) => (curr === stepIdx ? null : curr));
      setLaunchedPrefilledIdx((curr) => (curr === stepIdx ? null : curr));
    }, 2200);
  };

  const badgeLabel =
    loadout.source === 'daily'
      ? "Today's $0 Loadout"
      : loadout.source === 'shared'
        ? 'Shared $0 Stack'
        : loadout.source === 'shuffle'
          ? '$0 Stack'
          : 'Live Loadout';

  const progressRatio =
    loadout.steps.length > 1
      ? Math.min(1, completedSteps.size / (loadout.steps.length - 1))
      : completedSteps.size > 0
        ? 1
        : 0;
  const trackFillClass =
    completedSteps.size === 0
      ? 'h-0'
      : progressRatio >= 1
        ? 'h-full'
        : progressRatio >= 0.5
          ? 'h-1/2'
          : 'h-1/4';

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label={`${loadout.label} AI loadout`}
      className="loadout-card-enter nexus-machined-slab relative mx-auto w-full max-w-2xl rounded-[24px] px-4 py-3.5 text-left will-change-transform sm:px-5 sm:py-4"
    >
      {/* Single Living Spatial Friend — Glides beside the active stage without taking layout height */}
      {onOpenHelm && (
        <HelmCompanion
          stage={guideStage}
          swoopNonce={swoopNonce}
          celebrating={helmMood === 'happy'}
          onDismiss={() => setGuideStage('quiet')}
          onAskHelm={onOpenHelm}
        />
      )}

      {/* Clean Header Row (No duplicate mascot icon so full title renders untruncated) */}
      <div className="flex items-start justify-between gap-2 pb-1.5">
        <div className="min-w-0 flex-1 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[11px] font-medium tracking-tight text-emerald-300/90">
              {helmStatusText || badgeLabel}
            </span>
            <span aria-hidden="true" className="shrink-0 text-white/20">
              ·
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-[#8A9892]">
              {completedSteps.size > 0
                ? `${completedSteps.size}/${loadout.steps.length} done`
                : `${loadout.steps.length} ${loadout.steps.length === 1 ? 'step' : 'steps'}`}
            </span>
          </div>
          <h2 className="mt-0.5 font-display text-[15.5px] font-semibold leading-snug tracking-[-0.02em] text-[#F4F7F5] sm:text-[17.5px]">
            {loadout.label}
          </h2>
        </div>

        <button
          type="button"
          onClick={onShuffleAgain}
          aria-label="Shuffle another $0 stack"
          className="nexus-tactile optical-pill optical-trim inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 text-[11.5px] font-medium whitespace-nowrap text-[#CBD5D0] hover:bg-white/[0.08] hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>New Stack</span>
        </button>
      </div>

      {/* Smart Swap-Friction Detection Pill */}
      {showNoSignupPrompt && onFilterNoSignup && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/[0.09] px-3 py-1.5 text-left">
          <span className="text-[11px] font-medium text-emerald-100">
            Want zero-login tools only?
          </span>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onFilterNoSignup();
            }}
            className="nexus-tactile cursor-pointer rounded-full border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-emerald-200 hover:bg-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Filter No Sign-Up
          </button>
        </div>
      )}

      {/* Recessed Hardware Step Modules with Magnetic Forge Conduit Sweep */}
      <ol className="relative space-y-1.5 border-t border-white/[0.06] pt-2 sm:space-y-2 sm:pt-2.5">
        {/* Pulsing vertical conduit spine + kinetic Magnetic Forge sweep */}
        <span
          aria-hidden="true"
          className="nexus-conduit-line pointer-events-none absolute left-[22px] top-6 bottom-6 w-[2px] overflow-hidden rounded-full bg-gradient-to-b from-emerald-400/60 via-emerald-400/30 to-teal-300/20"
        >
          <span
            className={`block w-full bg-gradient-to-b from-emerald-300 to-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${trackFillClass}`}
          />
          {forgeNonce > 0 && (
            <span
              key={`forge-sweep-${forgeNonce}`}
              className="forge-conduit-sweep absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-emerald-200 to-transparent"
            />
          )}
        </span>

        {loadout.steps.map((step, idx) => {
          const isDone = completedSteps.has(idx);
          const isCopiedNow = copiedStepIdx === idx;
          const isLaunchedPrefilled = launchedPrefilledIdx === idx;
          const stepLaunch = buildPromptLaunchUrl(step.model, customizedPrompt);
          const stepHref = stepLaunch.prefilled
            ? stepLaunch.url
            : step.model.affiliateUrl || step.model.url;
          const paddedStep = String(step.stepNumber).padStart(2, '0');
          const staggerClass =
            STEP_STAGGER_CLASSES[idx] || '[animation-delay:90ms]';

          return (
            <li
              key={`${loadout.id}-${forgeNonce}-step-${idx}-${step.model.id}`}
              className={`nexus-step-module relative flex items-center gap-2 rounded-xl px-2.5 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2 ${
                forgeNonce > 0 ? `forge-step-snap ${staggerClass}` : ''
              }`}
            >
              {/* Circular step node on the conduit spine */}
              <span
                aria-hidden="true"
                className={`relative z-10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold tabular-nums transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isDone
                    ? 'bg-[#10B981] text-[#050807] shadow-[0_0_14px_rgba(16,185,129,0.65)]'
                    : 'border border-emerald-400/45 bg-[#0C1210] text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.22)]'
                }`}
              >
                {isDone ? (
                  <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
                ) : (
                  paddedStep
                )}
              </span>

              {/* Real 22x22 tool favicon with crisp frame & SVG fallback */}
              <span
                aria-hidden="true"
                className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.06] p-0.5"
              >
                <StepFavicon model={step.model} />
              </span>

              {/* Clickable row (launches with ?q= prompt when supported + copies fallback) */}
              <a
                href={stepHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  handleStepExecute(idx, step.role, step.model, stepLaunch.prefilled)
                }
                className="group/row flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-display text-[14px] font-semibold tracking-[-0.015em] text-[#F4F7F5] transition-colors group-hover/row:text-emerald-200 sm:text-[14.5px]">
                      {step.model.name}
                    </span>
                    <ArrowUpRight
                      className="hidden h-3.5 w-3.5 shrink-0 text-[#8A9892]/60 transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-emerald-300 sm:inline-block"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="truncate text-[11.5px] text-[#8A9892] sm:text-[12px]">
                    {step.role}
                  </p>
                </div>

                {/* Explicit auto-copy / ?q= launch confirmation badge */}
                <span
                  className={`optical-pill optical-trim inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium whitespace-nowrap transition-all duration-200 sm:text-[10.5px] ${
                    isCopiedNow
                      ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.6)]'
                      : 'border-white/[0.09] bg-white/[0.03] text-[#9BA8A2] group-hover/row:border-emerald-400/35 group-hover/row:bg-emerald-500/[0.1] group-hover/row:text-emerald-200'
                  }`}
                >
                  {isCopiedNow
                    ? isLaunchedPrefilled
                      ? '✓ Launched with Prompt'
                      : '✓ Prompt Copied'
                    : stepLaunch.prefilled
                      ? 'Launch w/ Prompt ↗'
                      : 'Copy & Open ↗'}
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

      {/* Recessed Prompt Terminal Tray */}
      <div className="nexus-cockpit-input mt-2 rounded-xl bg-black/45 p-2.5">
        <p className="mb-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300/75">
          STARTER PROMPT
        </p>
        <p className="text-[11.5px] leading-[1.6] text-[#CBD5D0] sm:text-[12px] sm:leading-[1.72]">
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
                className={`auto-size-input mx-0.5 my-0.5 inline-block h-[22px] cursor-text rounded-md border px-1.5 py-0 align-baseline text-[11px] font-medium leading-[20px] transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#10B981]/60 sm:h-[23px] sm:px-2 sm:text-[11.5px] sm:leading-[21px] ${
                  hasValue
                    ? 'border-emerald-400/55 bg-emerald-500/22 text-emerald-50 shadow-[0_0_12px_-6px_rgba(16,185,129,0.65)]'
                    : 'border-emerald-400/30 bg-emerald-500/14 text-emerald-200 placeholder:text-emerald-300/90 hover:border-emerald-400/50 hover:bg-emerald-500/22'
                }`}
              />
            );
          })}
        </p>
      </div>

      {/* Bottom Action Bar: Primary Copy CTA + Copy Stack Link + Save Loadout + Agent JSON */}
      <div className="mt-2 flex flex-col gap-1.5 sm:mt-2.5 sm:flex-row sm:items-center sm:gap-2">
        <button
          type="button"
          onClick={handleCopyPrimary}
          className="nexus-tactile inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_24px_-8px_rgba(16,185,129,0.55)] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:h-11 sm:flex-1"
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

        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:shrink-0 sm:gap-1.5">
          <button
            type="button"
            onClick={handleShareClick}
            className={`nexus-tactile inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-11 sm:px-3 sm:text-[12px] ${
              copiedShareLink
                ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-200'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-emerald-400/40 hover:bg-white/[0.08] hover:text-[#F4F7F5]'
            }`}
          >
            {copiedShareLink ? (
              <span>✓ Link Copied</span>
            ) : (
              <>
                <Share2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Copy Stack Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-pressed={isStackSaved}
            onClick={onToggleSaveStack}
            className={`nexus-tactile inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-11 sm:px-3 sm:text-[12px] ${
              isStackSaved
                ? 'border-amber-400/40 bg-amber-400/14 text-amber-200 hover:bg-amber-400/20'
                : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-white/20 hover:bg-white/[0.08] hover:text-[#F4F7F5]'
            }`}
          >
            <Bookmark
              className={`h-3 w-3 shrink-0 ${
                isStackSaved ? 'fill-amber-300 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isStackSaved ? 'Saved' : 'Save Loadout'}</span>
          </button>

          {onCopyAgentJson && (
            <button
              type="button"
              onClick={handleAgentJsonClick}
              className={`nexus-tactile inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:h-11 sm:px-3 sm:text-[12px] ${
                copiedAgentJson
                  ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-200'
                  : 'border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-emerald-400/40 hover:bg-white/[0.08] hover:text-[#F4F7F5]'
              }`}
            >
              {copiedAgentJson ? (
                <span>✓ JSON Copied</span>
              ) : (
                <>
                  <Braces className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Agent JSON</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
