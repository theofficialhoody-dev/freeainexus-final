import { ArrowUpRight, Check, Copy, Share2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RadarModel } from '../types/radar';
import { getAccessIndicator, getOutcomeCategoryLabel } from '../utils/router';

interface ToolDetailModalProps {
  model: RadarModel | null;
  onClose: () => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onShareCard: (model: RadarModel) => Promise<void> | void;
  onLaunch: (model: RadarModel) => void;
}

export function ToolDetailModal({
  model,
  onClose,
  onCopyText,
  onShareCard,
  onLaunch,
}: ToolDetailModalProps) {
  const [copiedField, setCopiedField] = useState<
    'prompt' | 'setup' | 'share' | null
  >(null);

  useEffect(() => {
    if (!model) return;
    setCopiedField(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [model, onClose]);

  if (!model) return null;

  const access = getAccessIndicator(model);
  const categoryLabel = getOutcomeCategoryLabel(model);
  const launchUrl = model.affiliateUrl || model.url;

  const handleCopy = async (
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`tool-modal-title-${model.id}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="support-popover-enter flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/[0.12] bg-[#0D1016] shadow-[0_32px_96px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 pt-6 pb-5 sm:px-8 sm:pt-7">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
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
              <span className="text-[#9CA3AF]">{categoryLabel}</span>
            </div>

            <h2
              id={`tool-modal-title-${model.id}`}
              className="mt-2 font-display text-2xl font-bold tracking-tight text-white break-words sm:text-[1.75rem]"
            >
              {model.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tool details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-[#9CA3AF] transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="radar-scroll space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
          {/* Plain-English description */}
          <div>
            <p className="text-sm leading-relaxed text-[#E5E7EB] sm:text-[15px]">
              {model.purpose}
            </p>
            <p className="mt-2 font-mono text-xs text-[#9CA3AF]">
              Free tier details: {model.freeReality}
            </p>
          </div>

          {/* Starter Prompt */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9CA3AF]">
                Starter Prompt
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'prompt',
                    model.starterPrompt,
                    'Starter prompt copied.'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#10B981] transition-colors hover:bg-[#10B981]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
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
            <p className="whitespace-pre-wrap break-words rounded-2xl border border-white/[0.08] bg-[#080A0E] p-4 text-sm leading-relaxed text-white/90">
              {model.starterPrompt}
            </p>
          </div>

          {/* Quick Start / Setup */}
          {model.setupSnippet && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#9CA3AF]">
                  Quick Start
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'setup',
                      model.setupSnippet,
                      'Setup snippet copied.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  {copiedField === 'setup' ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[#10B981]"
                        aria-hidden="true"
                      />
                      <span className="text-[#10B981]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-2xl border border-white/[0.08] bg-[#080A0E] p-4 font-mono text-xs leading-relaxed text-[#10B981]">
                {model.setupSnippet}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-white/[0.06] bg-[#0B0D11]/90 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <button
            type="button"
            onClick={() => handleCopy('share', '')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:min-h-[40px]"
          >
            {copiedField === 'share' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span className="text-[#10B981]">Summary Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share</span>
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
            onClick={() => {
              onLaunch(model);
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 font-display text-sm font-semibold text-[#06080B] shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D11] sm:min-h-[40px]"
          >
            <span>Open Free Tool</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
