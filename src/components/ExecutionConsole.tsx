import {
  ArrowUpRight,
  Check,
  Copy,
  Pencil,
  Share2,
} from 'lucide-react';
import {
  forwardRef,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  PromptContextChip,
  RadarModel,
  ToolCategory,
} from '../types/radar';
import { PROMPT_PRESET_CHIPS } from '../utils/router';

interface ExecutionConsoleProps {
  model: RadarModel;
  editablePrompt: string;
  activePreset: PromptContextChip | null;
  isLocking?: boolean;
  onChangePrompt: (value: string) => void;
  onSelectPreset: (preset: PromptContextChip) => void;
  onResetPrompt: () => void;
  onCopyAndLaunch: (model: RadarModel) => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onShareCard: (model: RadarModel) => Promise<void> | void;
}

interface SmartSwapChip {
  label: string;
  phrase: string;
}

const SLIDE_OFFSET_CLASSES = [
  'translate-x-0',
  'translate-x-full',
  'translate-x-[200%]',
  'translate-x-[300%]',
] as const;

const GENERIC_REALITY_TOKENS = new Set([
  '100% FREE',
  'OPEN SOURCE',
  'FREE TIER',
  'NO CARD',
  'NO ACCOUNT NEEDED',
  'MIT',
  'APACHE 2.0',
]);

function parseCompactSpecs(model: RadarModel): string[] {
  const parts = model.freeReality
    .split('•')
    .map((part) => part.trim())
    .filter(Boolean);
  const isGreen = model.status === 'green';

  let cost = isGreen ? '$0' : '$0 TIER';
  if (parts[0]?.includes('OPEN SOURCE')) {
    cost = parts.includes('MIT') ? '$0 • MIT' : '$0 OSS';
  }

  const limitCandidate = parts.find(
    (part) => !GENERIC_REALITY_TOKENS.has(part)
  );
  const limit = limitCandidate || (isGreen ? 'UNLIMITED' : 'CAPPED');

  let auth = 'FREE ACCOUNT';
  if (model.noSignup) {
    auth = 'NO SIGN-UP';
  } else if (parts.some((p) => p.includes('NO CARD'))) {
    auth = 'NO CARD';
  } else if (parts.some((p) => p.includes('NO ACCOUNT'))) {
    auth = 'NO ACCOUNT';
  }

  return [cost, limit, auth];
}

function getNaturalModeIndex(category: ToolCategory): number {
  if (category === 'Coding & Agents') return 0;
  if (category === 'Open Source & Dev') return 1;
  if (category === 'Image & Video' || category === 'Music & Audio') return 2;
  return 3;
}

function getSmartSwapChips(category: ToolCategory): SmartSwapChip[] {
  if (category === 'Image & Video') {
    return [
      { label: 'Product Hero Shot', phrase: 'a matte-obsidian product hero shot with 35mm rim light' },
      { label: '24fps Cinema B-Roll', phrase: 'smooth 24fps anamorphic cinema B-roll' },
      { label: 'Minimalist Emblem', phrase: 'a sharp geometric minimalist vector emblem' },
      { label: 'YouTube Thumbnail', phrase: 'a high-contrast 16:9 YouTube thumbnail layout' },
    ];
  }

  if (category === 'Music & Audio') {
    return [
      { label: '108 BPM Synthwave', phrase: '108 BPM analog synthwave groove with crisp snare' },
      { label: 'Podcast Intro Stem', phrase: 'a clean 12-second broadcast podcast intro stem' },
      { label: 'Ambient UI Loop', phrase: 'a seamless ambient electronic background loop' },
      { label: 'Lo-Fi Vocal Hook', phrase: 'a mellow 90 BPM lo-fi Rhodes chorus hook' },
    ];
  }

  if (category === 'Chat & Research') {
    return [
      { label: 'Cited Executive Brief', phrase: 'a cited 5-bullet executive brief with primary links' },
      { label: 'PDF Audit Matrix', phrase: 'a page-cited PDF contradiction & risk audit matrix' },
      { label: 'SQL Schema Spec', phrase: 'a normalized SQL schema with minimal indexes' },
      { label: '2026 Benchmark Table', phrase: 'a 2026 comparison table of free-tier caps and latency' },
    ];
  }

  return [
    { label: 'Full-Stack SaaS', phrase: 'a full-stack TypeScript SaaS ready for $0 deployment' },
    { label: 'CLI Automation', phrase: 'an idempotent CLI automation script with dry-run mode' },
    { label: 'Chrome Extension', phrase: 'a lightweight Manifest V3 Chrome extension' },
    { label: 'API Integration', phrase: 'a typed API integration with retry backoff' },
  ];
}

function morphPromptWithPhrase(
  currentPrompt: string,
  previousPhrase: string | null,
  nextPhrase: string
): string {
  const trimmed = currentPrompt.trim();
  if (previousPhrase && trimmed.includes(previousPhrase)) {
    return trimmed.replace(previousPhrase, nextPhrase);
  }
  const cleanBase = trimmed.replace(/[.!?]+$/, '');
  return `${cleanBase}, tailored for ${nextPhrase}.`;
}

function isShellCommand(snippet: string): boolean {
  return /^(npx|npm|curl|pip|go|code|ollama|python)\b/i.test(snippet.trim());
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
      <mark className="inline rounded-md border border-[#10B981]/30 bg-[#10B981]/15 px-2 py-0.5 text-[#10B981] shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]">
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
      editablePrompt,
      activePreset,
      isLocking = false,
      onChangePrompt,
      onSelectPreset,
      onResetPrompt,
      onCopyAndLaunch,
      onCopyText,
      onShareCard,
    },
    ref
  ) {
    const [copiedField, setCopiedField] = useState<
      'prompt' | 'setup' | 'share' | null
    >(null);
    const [morphingLaunch, setMorphingLaunch] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [activeSwapLabel, setActiveSwapLabel] = useState<string | null>(null);
    const [swappedPhrase, setSwappedPhrase] = useState<string | null>(null);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const morphTimerRef = useRef<number | null>(null);

    const isLiveFree = model.status === 'green';
    const launchUrl = model.affiliateUrl || model.url;
    const specTokens = useMemo(() => parseCompactSpecs(model), [model]);
    const smartChips = useMemo(
      () => getSmartSwapChips(model.category),
      [model.category]
    );

    const activeModeIndex = activePreset
      ? PROMPT_PRESET_CHIPS.indexOf(activePreset)
      : getNaturalModeIndex(model.category);
    const slideOffsetClass =
      SLIDE_OFFSET_CLASSES[activeModeIndex] || 'translate-x-0';

    // Reset living-token state immediately when switching tools
    useEffect(() => {
      setActiveSwapLabel(null);
      setSwappedPhrase(null);
      setIsEditing(false);
      setMorphingLaunch(false);
    }, [model.id]);

    // Auto-focus inline editorial textarea when clicking into edit mode
    useEffect(() => {
      if (isEditing) {
        textareaRef.current?.focus();
      }
    }, [isEditing]);

    const handleCopyField = async (
      field: 'prompt' | 'setup' | 'share',
      value: string,
      toastMessage?: string
    ) => {
      if (field === 'share') {
        await onShareCard(model);
      } else {
        await onCopyText(value, toastMessage);
      }
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    };

    const handleLaunchClick = () => {
      onCopyAndLaunch(model);
      setMorphingLaunch(true);
      if (morphTimerRef.current) {
        window.clearTimeout(morphTimerRef.current);
      }
      morphTimerRef.current = window.setTimeout(() => {
        setMorphingLaunch(false);
      }, 2000);
    };

    const handleSmartSwap = (chip: SmartSwapChip) => {
      const nextPrompt = morphPromptWithPhrase(
        editablePrompt || model.starterPrompt,
        swappedPhrase,
        chip.phrase
      );
      setActiveSwapLabel(chip.label);
      setSwappedPhrase(chip.phrase);
      setIsEditing(false);
      onChangePrompt(nextPrompt);
    };

    const handleModeSelect = (preset: PromptContextChip) => {
      setActiveSwapLabel(null);
      setSwappedPhrase(null);
      setIsEditing(false);
      onSelectPreset(preset);
    };

    const highlightTarget = swappedPhrase || activePreset || null;

    const promptLength = editablePrompt.trim().length;
    const editorRows = Math.max(
      3,
      Math.min(8, Math.ceil((promptLength || 60) / 52))
    );

    const formattedSetup = model.setupSnippet
      ? isShellCommand(model.setupSnippet)
        ? `$ ${model.setupSnippet}`
        : model.setupSnippet
      : '';

    return (
      <section
        ref={ref}
        aria-label={`Spatial Living-Token Prompt Chamber for ${model.name}`}
        className={`relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border bg-[#0B0E14]/68 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 ${
          isLocking
            ? 'border-[#10B981]/45 shadow-[0_28px_80px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(16,185,129,0.45)]'
            : 'border-white/[0.09] shadow-[0_28px_80px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(16,185,129,0.2)]'
        }`}
      >
        {/* 1. UNIFIED TOP HEADER STRIP */}
        <div className="relative z-10 flex flex-col gap-4 border-b border-white/[0.06] px-6 pt-7 pb-5 sm:px-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white break-words sm:text-3xl">
              {model.name}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#9CA3AF] break-words sm:text-base">
              {model.purpose}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end lg:pt-1">
            {specTokens.map((token, idx) => (
              <span
                key={`${token}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-white tabular-nums"
              >
                {idx === 0 && (
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isLiveFree ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{token}</span>
              </span>
            ))}

            <button
              type="button"
              onClick={() => handleCopyField('share', '')}
              aria-label={`Share ${model.name} status`}
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              {copiedField === 'share' ? (
                <>
                  <Check
                    className="h-3 w-3 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <span className="text-[#10B981]">Shared</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 2. INTERACTIVE "LIVING PROMPT" CANVAS (LARGE EDITORIAL TYPOGRAPHY) */}
        <div className="relative z-10 bg-[#080A0E]/40 px-6 py-7 sm:px-10">
          {/* Subtle Editorial Utility Bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-widest text-[#9CA3AF] uppercase">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              />
              <span>LIVING PROMPT</span>
            </span>

            <div className="flex items-center gap-4">
              {(activePreset !== null ||
                activeSwapLabel !== null ||
                editablePrompt !== model.starterPrompt) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveSwapLabel(null);
                    setSwappedPhrase(null);
                    setIsEditing(false);
                    onResetPrompt();
                  }}
                  className="font-mono text-[11px] text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
                >
                  Reset
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleCopyField(
                    'prompt',
                    editablePrompt || model.starterPrompt,
                    'Prompt copied. Ready to paste.'
                  )
                }
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#10B981] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
              >
                {copiedField === 'prompt' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Editorial Living-Token Surface (Click anywhere to edit inline) */}
          {isEditing ? (
            <div>
              <label htmlFor={`console-prompt-${model.id}`} className="sr-only">
                Edit prompt for {model.name}
              </label>
              <textarea
                ref={textareaRef}
                id={`console-prompt-${model.id}`}
                rows={editorRows}
                value={editablePrompt}
                onChange={(e) => onChangePrompt(e.target.value)}
                onBlur={() => setIsEditing(false)}
                className="w-full resize-none whitespace-pre-wrap break-words bg-transparent font-sans text-lg font-normal leading-relaxed text-white focus:outline-none sm:text-xl"
              />
            </div>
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
              aria-label={`Prompt for ${model.name}. Click to edit inline.`}
              className="cursor-text whitespace-pre-wrap break-words font-sans text-lg font-normal leading-relaxed text-white transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded-lg sm:text-xl"
            >
              {renderLivingPrompt(editablePrompt, highlightTarget)}
            </div>
          )}

          {/* 1-Tap Smart-Swap Chips Directly Beneath the Editorial Prompt */}
          <div
            aria-label="1-tap smart-swap prompt phrases"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            <span className="font-mono text-[10.5px] tracking-wider text-[#9CA3AF]/75 uppercase">
              Smart-Swap:
            </span>
            {smartChips.map((chip) => {
              const isActive = activeSwapLabel === chip.label;
              return (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSmartSwap(chip)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    isActive
                      ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981] shadow-[0_0_16px_-6px_rgba(16,185,129,0.55)]'
                      : 'border-white/10 bg-white/[0.03] text-[#9CA3AF] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. FUSED HARDWARE CONTROL DOCK */}
        <div className="relative z-10 flex flex-col items-stretch justify-between gap-4 border-t border-white/[0.08] bg-[#0B0E14]/75 px-6 py-4 sm:px-10 lg:flex-row lg:items-center">
          {/* Left: Sleek Segmented Prompt Mode Bar with CSS Sliding Specular Indicator */}
          <div
            role="group"
            aria-label="Prompt mode switcher"
            className="relative grid grid-cols-4 items-center rounded-xl border border-white/10 bg-[#080A0E] p-1 lg:min-w-[330px]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-lg border border-white/15 bg-[#161B24] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_16px_rgba(0,0,0,0.5)] transition-transform duration-200 ease-out ${slideOffsetClass}`}
            />

            {PROMPT_PRESET_CHIPS.map((preset, idx) => {
              const isActive = idx === activeModeIndex;
              const isSelected = activePreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleModeSelect(preset)}
                  className={`relative z-10 flex h-9 items-center justify-center rounded-lg px-1 font-mono text-[10.5px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:px-2.5 sm:text-[11px] ${
                    isActive
                      ? 'font-semibold text-white'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <span className="text-center break-words">{preset}</span>
                </button>
              );
            })}
          </div>

          {/* Center: Clean Clickable Command Pill (when setupSnippet exists) */}
          {formattedSetup && (
            <button
              type="button"
              onClick={() =>
                handleCopyField(
                  'setup',
                  model.setupSnippet,
                  'Setup command copied.'
                )
              }
              aria-label={`Copy setup: ${model.setupSnippet}`}
              className="inline-flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left font-mono text-xs leading-relaxed text-[#10B981] transition-colors hover:border-[#10B981]/45 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] lg:max-w-[300px]"
            >
              <span className="whitespace-pre-wrap break-words">
                {formattedSetup}
              </span>
              {copiedField === 'setup' ? (
                <Check
                  className="h-3.5 w-3.5 shrink-0 text-[#10B981]"
                  aria-hidden="true"
                />
              ) : (
                <Copy
                  className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]"
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          {/* Right: Morphing Primary Emerald Launch CTA */}
          <a
            href={launchUrl}
            target="_blank"
            rel={
              model.affiliateUrl
                ? 'noopener noreferrer sponsored'
                : 'noopener noreferrer'
            }
            onClick={handleLaunchClick}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-7 py-3.5 font-sans text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:ml-auto whitespace-nowrap ${
              morphingLaunch
                ? 'bg-emerald-300 text-[#06080B] shadow-[0_0_32px_rgba(16,185,129,0.5)]'
                : 'bg-[#10B981] text-[#06080B] shadow-[0_0_28px_rgba(16,185,129,0.3)] hover:bg-[#0EA572]'
            }`}
          >
            {morphingLaunch ? (
              <>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Copied — Launching {model.name}...</span>
              </>
            ) : (
              <>
                <span>Copy Prompt &amp; Open {model.name}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </>
            )}
          </a>
        </div>
      </section>
    );
  }
);
