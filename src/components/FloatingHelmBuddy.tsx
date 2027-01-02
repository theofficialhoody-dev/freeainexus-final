import { triggerHaptic } from '../utils/motion';
import { HelmBuddy, HelmMood } from './HelmBuddy';

interface FloatingHelmBuddyProps {
  mood: HelmMood;
  dashNonce: number;
  bubbleText: string | null;
  onOrbClick: () => void;
  onBubbleClick?: () => void;
}

export function FloatingHelmBuddy({
  mood,
  dashNonce,
  bubbleText,
  onOrbClick,
  onBubbleClick,
}: FloatingHelmBuddyProps) {
  const isDashing = mood === 'shuffling';
  const motionClass = isDashing
    ? 'helm-dashing'
    : 'helm-floating-pram';

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-[78px] right-3.5 z-40 flex items-center gap-2"
    >
      {bubbleText && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            if (onBubbleClick) {
              onBubbleClick();
            } else {
              onOrbClick();
            }
          }}
          className="nexus-liquid-nav nexus-tactile pointer-events-auto max-w-[210px] cursor-pointer rounded-2xl border-emerald-400/35 px-3 py-2 text-left text-xs font-medium leading-snug text-[#F4F7F5] shadow-[0_12px_28px_-10px_rgba(0,0,0,0.85),0_0_20px_-8px_rgba(16,185,129,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          {bubbleText}
        </button>
      )}

      <button
        key={isDashing ? `helm-dash-${dashNonce}` : `helm-pram`}
        type="button"
        onClick={() => {
          triggerHaptic();
          onOrbClick();
        }}
        aria-label="Helm floating co-pilot"
        title="Tap Helm for a tip or surprise $0 stack"
        className={`nexus-liquid-nav pointer-events-auto inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full !border-emerald-400/40 shadow-[0_8px_24px_rgba(16,185,129,0.35)] transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${motionClass}`}
      >
        <HelmBuddy mood={mood === 'shuffling' ? 'idle' : mood} size={24} />
      </button>
    </div>
  );
}
