import {
  ArrowUpRight,
  Check,
  Copy,
  Share2,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { forwardRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import { getCategoryPresets } from '../utils/router';

interface ExecutionConsoleProps {
  model: RadarModel;
  editablePrompt: string;
  activePreset: string | null;
  isLocking?: boolean;
  onChangePrompt: (value: string) => void;
  onSelectPreset: (presetLabel: string) => void;
  onResetPrompt: () => void;
  onCopyAndLaunch: (model: RadarModel) => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onShareCard: (model: RadarModel) => Promise<void> | void;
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

    const isLiveFree = model.status === 'green';
    const launchUrl = model.affiliateUrl || model.url;
    const fullReality = model.noSignup
      ? `${model.freeReality} • NO SIGN-UP`
      : model.freeReality;
    const categoryPresets = getCategoryPresets(model.category);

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

    return (
      <section
        ref={ref}
        aria-label={`Execution console for ${model.name}`}
        className={`rounded-3xl border bg-[#11141B]/90 p-6 backdrop-blur-2xl transition-all duration-300 sm:p-10 ${
          isLocking
            ? 'border-[#10B981]/70 shadow-[0_0_90px_-14px_rgba(16,185,129,0.42)]'
            : 'border-white/[0.08] shadow-[0_0_80px_-20px_rgba(16,185,129,0.18)]'
        }`}
      >
        {/* Header: Zero-Clipping Badges + Full Title */}
        <div className="flex flex-wrap items-start justify-between gap-4">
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
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:border-white/[0.18] hover:text-white"
          >
            {copiedField === 'share' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span className="text-[#10B981]">Shared</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        {/* Full Unclipped Description */}
        <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
          {model.purpose}
        </p>

        {/* 1-Tap Prompt Mad-Libs Customizer */}
        <div className="mt-7 border-t border-white/[0.07] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-medium text-white">
                Prompt Mad-Libs — 1-Tap Presets
              </span>
            </div>

            <div className="flex items-center gap-3">
              {(activePreset !== null ||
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

          {/* 4 Category-Tailored Smart-Fill Preset Chips */}
          <div
            role="group"
            aria-label="Prompt preset chips"
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            {categoryPresets.map((preset) => {
              const isActive = activePreset === preset.label;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectPreset(preset.label)}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    isActive
                      ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981]'
                      : 'border-[#10B981]/25 bg-[#10B981]/[0.04] text-[#9CA3AF] hover:border-[#10B981]/50 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Editable Monospace Prompt Box */}
          <label htmlFor={`console-prompt-${model.id}`} className="sr-only">
            Editable prompt for {model.name}
          </label>
          <textarea
            id={`console-prompt-${model.id}`}
            rows={4}
            value={editablePrompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            className="mt-3 w-full resize-none whitespace-pre-wrap break-words rounded-2xl border border-white/[0.08] bg-[#07090D] p-4 font-mono text-xs leading-relaxed text-white/95 focus:border-[#10B981]/60 focus:outline-none sm:text-[13px]"
          />
        </div>

        {/* Recessed Terminal Snippet (when setupSnippet exists) */}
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

            <pre className="whitespace-pre-wrap break-all rounded-2xl border border-white/[0.07] bg-[#07090D] p-4 font-mono text-xs leading-relaxed text-[#10B981]">
              {model.setupSnippet}
            </pre>
          </div>
        )}

        {/* Massive Primary CTA + Clean Secondary Copy Setup */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href={launchUrl}
            target="_blank"
            rel={
              model.affiliateUrl
                ? 'noopener noreferrer sponsored'
                : 'noopener noreferrer'
            }
            onClick={() => onCopyAndLaunch(model)}
            className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-6 py-3.5 text-center text-sm font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-base"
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
            className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.03] px-5 py-3.5 text-sm font-medium text-white transition-colors hover:border-white/[0.2] hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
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
      </section>
    );
  }
);
