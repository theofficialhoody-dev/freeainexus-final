import {
  ArrowUpRight,
  Check,
  Copy,
  Share2,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { forwardRef, useState } from 'react';
import { PromptContextChip, RadarModel } from '../types/radar';

const CONTEXT_CHIPS: PromptContextChip[] = [
  'Web App',
  'Automation',
  'Creative',
  'Research',
];

interface ExecutionConsoleProps {
  model: RadarModel;
  editablePrompt: string;
  activeContext: PromptContextChip | null;
  isLocking?: boolean;
  isMobileSheet?: boolean;
  onChangePrompt: (value: string) => void;
  onToggleContext: (chip: PromptContextChip) => void;
  onResetPrompt: () => void;
  onCopyAndLaunch: (model: RadarModel) => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onShareCard: (model: RadarModel) => Promise<void> | void;
  onCloseMobileSheet?: () => void;
}

export const ExecutionConsole = forwardRef<HTMLDivElement, ExecutionConsoleProps>(
  function ExecutionConsole(
    {
      model,
      editablePrompt,
      activeContext,
      isLocking = false,
      isMobileSheet = false,
      onChangePrompt,
      onToggleContext,
      onResetPrompt,
      onCopyAndLaunch,
      onCopyText,
      onShareCard,
      onCloseMobileSheet,
    },
    ref
  ) {
    const [copiedField, setCopiedField] = useState<
      'prompt' | 'setup' | 'share' | null
    >(null);

    const isLiveFree = model.status === 'green';
    const launchUrl = model.affiliateUrl || model.url;
    const fullReality = model.noSignup
      ? `${model.freeReality} • NO SIGN-UP`
      : model.freeReality;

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

    const actionButtons = (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <a
          href={launchUrl}
          target="_blank"
          rel={
            model.affiliateUrl
              ? 'noopener noreferrer sponsored'
              : 'noopener noreferrer'
          }
          onClick={() => onCopyAndLaunch(model)}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 text-center text-sm font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span>Copy Prompt &amp; Open {model.name}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={() =>
            handleCopyField(
              'setup',
              model.setupSnippet || model.starterPrompt,
              'Setup copied. Ready to paste.'
            )
          }
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] px-5 py-3 text-sm font-medium text-white transition-colors hover:border-white/[0.2] hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] shrink-0"
        >
          {copiedField === 'setup' ? (
            <>
              <Check className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              <span className="text-[#10B981]">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
              <span>Copy Setup</span>
            </>
          )}
        </button>
      </div>
    );

    return (
      <div
        ref={ref}
        className={
          isMobileSheet
            ? 'flex h-full flex-col bg-[#0B0D11] text-white'
            : `flex flex-col justify-between rounded-2xl border bg-[#11141B] p-6 transition-all duration-200 sm:p-8 lg:min-h-[640px] ${
                isLocking
                  ? 'border-[#10B981] shadow-[0_0_48px_-10px_rgba(16,185,129,0.45)]'
                  : 'border-white/[0.08] shadow-2xl'
              }`
        }
      >
        {/* Mobile Sheet Top Bar */}
        {isMobileSheet && (
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <span className="font-mono text-xs font-medium text-[#10B981]">
              Execution Console
            </span>
            {onCloseMobileSheet && (
              <button
                type="button"
                onClick={onCloseMobileSheet}
                aria-label="Close execution sheet"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-white transition-colors hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Main Content Body (Scrollable inside mobile sheet, natural inside desktop pane) */}
        <div className={isMobileSheet ? 'flex-1 overflow-y-auto px-4 py-5' : ''}>
          {/* Header: Clipped-Free Badges + Full Title */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] font-medium whitespace-normal leading-snug text-[#9CA3AF]">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isLiveFree ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{model.category}</span>
                </span>

                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-semibold whitespace-normal leading-snug tabular-nums break-words ${
                    isLiveFree
                      ? 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                      : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                  }`}
                >
                  {fullReality}
                </span>
              </div>

              <h2 className="mt-4 font-display text-2xl font-bold leading-tight tracking-tight text-white break-words sm:text-3xl">
                {model.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleCopyField('share', '')}
              aria-label={`Share ${model.name} status`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:border-white/[0.16] hover:text-white"
            >
              {copiedField === 'share' ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <span className="text-[#10B981]">Shared</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>

          {/* Full Unclipped Description */}
          <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
            {model.purpose}
          </p>

          {/* Interactive Smart-Fill Prompt Synth */}
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles
                  className="h-3.5 w-3.5 text-[#10B981]"
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-medium text-white">
                  Smart-Fill Prompt Synth
                </span>
              </div>

              <div className="flex items-center gap-3">
                {(activeContext !== null ||
                  editablePrompt !== model.starterPrompt) && (
                  <button
                    type="button"
                    onClick={onResetPrompt}
                    className="font-mono text-[11px] text-[#9CA3AF] transition-colors hover:text-white"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleCopyField(
                      'prompt',
                      editablePrompt || model.starterPrompt,
                      'Prompt copied. Ready to paste.'
                    )
                  }
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#10B981] transition-opacity hover:opacity-85"
                >
                  {copiedField === 'prompt' ? (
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
            </div>

            {/* 4 Tactile Emerald-Accented Context Pills */}
            <div
              role="group"
              aria-label="Prompt context chips"
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              {CONTEXT_CHIPS.map((chip) => {
                const isActive = activeContext === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onToggleContext(chip)}
                    className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isActive
                        ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981]'
                        : 'border-[#10B981]/25 bg-[#10B981]/[0.04] text-[#9CA3AF] hover:border-[#10B981]/50 hover:text-white'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Zero-Horizontal-Scroll Editable Prompt Textarea */}
            <label htmlFor={`console-prompt-${model.id}`} className="sr-only">
              Editable starter prompt for {model.name}
            </label>
            <textarea
              id={`console-prompt-${model.id}`}
              rows={4}
              value={editablePrompt}
              onChange={(e) => onChangePrompt(e.target.value)}
              className="mt-3 w-full resize-none whitespace-pre-wrap break-words rounded-xl border border-white/[0.08] bg-[#07090D] p-4 font-mono text-xs leading-relaxed text-white/95 focus:border-[#10B981]/60 focus:outline-none sm:text-[13px]"
            />
          </div>

          {/* Recessed Terminal Snippet (wraps cleanly without horizontal scroll) */}
          {model.setupSnippet && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#9CA3AF]">
                  <Terminal
                    className="h-3.5 w-3.5 text-[#10B981]"
                    aria-hidden="true"
                  />
                  <span>Setup / Terminal Command</span>
                </span>

                <button
                  type="button"
                  onClick={() =>
                    handleCopyField(
                      'setup',
                      model.setupSnippet,
                      'Setup copied. Ready to paste.'
                    )
                  }
                  aria-label="Copy setup snippet"
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[11px] text-[#10B981] transition-colors hover:bg-[#10B981]/10"
                >
                  {copiedField === 'setup' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="whitespace-pre-wrap break-all rounded-xl border border-white/[0.07] bg-[#07090D] p-4 font-mono text-xs leading-relaxed text-[#10B981]">
                {model.setupSnippet}
              </pre>
            </div>
          )}
        </div>

        {/* Sticky Thumb-Friendly Action Bar on Mobile Sheet OR Bottom CTA Bar on Desktop */}
        {isMobileSheet ? (
          <div className="sticky bottom-0 border-t border-white/[0.08] bg-[#0B0D11]/95 px-4 py-3 backdrop-blur-xl">
            {actionButtons}
          </div>
        ) : (
          <div className="mt-7 pt-2">{actionButtons}</div>
        )}
      </div>
    );
  }
);
