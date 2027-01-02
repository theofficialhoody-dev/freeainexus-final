import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { triggerHaptic } from '../utils/motion';
import { GhostMascot } from './BrandLogo';

export type HelmGuideStage = 'prompt' | 'step1' | 'step2' | 'step3' | 'quiet';

interface HelmCompanionProps {
  stage: HelmGuideStage;
  swoopNonce?: number;
  celebrating?: boolean;
  onDismiss: () => void;
  onAskHelm: () => void;
}

const STAGE_CONFIG: Record<
  HelmGuideStage,
  { posClass: string; whisper: string | null }
> = {
  prompt: {
    posClass: 'top-[195px] right-3',
    whisper: 'Tap a green [word] to tweak it, or tap Copy below.',
  },
  step1: {
    posClass: 'top-[68px] right-3',
    whisper: "1. Great! Now tap 'Copy & Open' on Step 01.",
  },
  step2: {
    posClass: 'top-[122px] right-3',
    whisper: '2. Awesome — next up is Step 02!',
  },
  step3: {
    posClass: 'top-[176px] right-3',
    whisper: '3. Final step! Finish up on Step 03.',
  },
  quiet: {
    posClass: '-top-4 right-3',
    whisper: null,
  },
};

/**
 * Single living spatial friend docked relative to the active LoadoutCard.
 * Glides vertically beside the active step without consuming any layout height.
 */
export function HelmCompanion({
  stage,
  swoopNonce = 0,
  celebrating = false,
  onDismiss,
  onAskHelm,
}: HelmCompanionProps) {
  const [swooping, setSwooping] = useState(false);

  useEffect(() => {
    if (swoopNonce <= 0) return;
    setSwooping(true);
    const timer = window.setTimeout(() => setSwooping(false), 740);
    return () => window.clearTimeout(timer);
  }, [swoopNonce]);

  const config = STAGE_CONFIG[stage];

  return (
    <div
      className={`helm-spatial-glider pointer-events-none absolute z-30 flex items-center gap-2 ${config.posClass}`}
    >
      {/* Warm Plain-English Whisper Pill (hidden in quiet mode) */}
      {config.whisper && (
        <div
          role="status"
          aria-live="polite"
          className="nexus-liquid-nav pointer-events-auto flex max-w-[205px] items-start gap-2 rounded-2xl border border-emerald-400/35 bg-[#09100E]/92 px-2.5 py-2 text-left shadow-[0_12px_30px_rgba(0,0,0,0.55)] sm:max-w-[238px]"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] leading-[1.35] text-[#E6EFEC]">
              {config.whisper}
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onAskHelm();
              }}
              className="cursor-pointer font-mono text-[10px] font-semibold text-emerald-300 hover:text-emerald-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              Ask Helm
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onDismiss();
            }}
            aria-label="Tuck Helm away"
            title="Dismiss tip"
            className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8FA199] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 38x38 Smoked-Glass Hover Pod with Restored Original Mascot SVG */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic();
          onAskHelm();
        }}
        aria-label="Ask Helm — interactive $0 AI guide"
        title="Ask Helm"
        className={`nexus-liquid-nav pointer-events-auto inline-flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-emerald-400/50 shadow-[0_8px_24px_rgba(16,185,129,0.35)] hover:border-emerald-300/80 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
          swooping ? 'helm-swoop-active' : 'helm-alive-idle'
        }`}
      >
        <GhostMascot
          size={24}
          idle={!celebrating && !swooping}
          hopping={swooping}
          celebrating={celebrating}
        />
      </button>
    </div>
  );
}
