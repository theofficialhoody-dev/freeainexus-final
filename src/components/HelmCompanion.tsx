import { X } from 'lucide-react';
import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { triggerHaptic } from '../utils/motion';
import { GhostMascot } from './BrandLogo';

export type HelmGuideStage = 'prompt' | 'step1' | 'step2' | 'step3' | 'quiet';

interface WakeParticle {
  id: number;
  x: number;
  y: number;
}

interface DropInspection {
  targetKey: string;
  title?: string;
  text: string;
  anchorX: number;
  anchorY: number;
}

interface HelmCompanionProps {
  stage: HelmGuideStage;
  isBuildView: boolean;
  swoopNonce?: number;
  celebrating?: boolean;
  onDismiss: () => void;
  onAskHelm: () => void;
}

const POD_SIZE = 40;
const HALF_POD = POD_SIZE / 2;
const PARTICLE_LIFETIME_MS = 560;
const PARTICLE_INTERVAL_MS = 28;
const MAX_PARTICLES = 12;

const STAGE_WHISPERS: Record<Exclude<HelmGuideStage, 'quiet'>, string> = {
  prompt: 'Tap a green [word] to tweak it, or tap Copy below.',
  step1: "1. Great! Now tap 'Copy & Open' on Step 01.",
  step2: '2. Awesome — next up is Step 02!',
  step3: '3. Final step! Finish up on Step 03.',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getSafeTargetPos(x: number, y: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x, y };
  const pad = 10;
  return {
    x: clamp(x, pad, Math.max(pad, window.innerWidth - POD_SIZE - pad)),
    y: clamp(y, pad, Math.max(pad, window.innerHeight - POD_SIZE - 88)),
  };
}

function computeStageAnchor(
  stage: HelmGuideStage,
  isBuildView: boolean
): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 260, y: 260 };

  if (!isBuildView) {
    return getSafeTargetPos(window.innerWidth - POD_SIZE - 16, 68);
  }

  const cardEl = document.querySelector<HTMLElement>('[data-helm-card="true"]');
  if (stage === 'quiet') {
    if (cardEl) {
      const r = cardEl.getBoundingClientRect();
      return getSafeTargetPos(r.right - POD_SIZE - 12, r.top - 16);
    }
    return getSafeTargetPos(window.innerWidth - POD_SIZE - 16, 68);
  }

  const targetSelector =
    stage === 'prompt'
      ? '[data-helm-target="prompt"]'
      : stage === 'step1'
        ? '[data-helm-target="step-1"]'
        : stage === 'step2'
          ? '[data-helm-target="step-2"]'
          : '[data-helm-target="step-3"]';

  const el = document.querySelector<HTMLElement>(targetSelector);
  if (el) {
    const r = el.getBoundingClientRect();
    const y =
      stage === 'prompt'
        ? r.top + 8
        : r.top + r.height / 2 - HALF_POD;
    const x = r.right - POD_SIZE - 10;
    return getSafeTargetPos(x, y);
  }

  if (cardEl) {
    const r = cardEl.getBoundingClientRect();
    const yOffset =
      stage === 'prompt' ? 195 : stage === 'step1' ? 68 : stage === 'step2' ? 122 : 176;
    return getSafeTargetPos(r.right - POD_SIZE - 12, r.top + yOffset);
  }

  return getSafeTargetPos(window.innerWidth - POD_SIZE - 16, 260);
}

function buildDropExplanation(el: HTMLElement): { title?: string; text: string } {
  const key = el.dataset.helmTarget || '';
  if (key === 'prompt') {
    return {
      title: 'Starter Prompt',
      text: 'Tap any green [word] to customize it for your project, then hit Copy below.',
    };
  }
  const tool = el.dataset.helmTool || 'This tool';
  const desc = el.dataset.helmDesc || 'Free AI tool verified by FreeAI Nexus.';
  const limit = el.dataset.helmLimit || '';
  const role = el.dataset.helmRole || '';

  if (key.startsWith('step-')) {
    const stepNum = key.replace('step-', '');
    return {
      title: `Step ${stepNum}: ${tool}`,
      text: `${role ? `${role}. ` : ''}${desc}${limit ? ` (${limit})` : ''}`,
    };
  }

  return {
    title: tool,
    text: `${desc}${limit ? ` Free cap: ${limit}.` : ''}`,
  };
}

function findDropTarget(
  centerX: number,
  centerY: number
): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-helm-target]')
  );
  let bestEl: HTMLElement | null = null;
  let bestDist = Infinity;
  const margin = 56;

  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const withinExpanded =
      centerX >= r.left - margin &&
      centerX <= r.right + margin &&
      centerY >= r.top - margin &&
      centerY <= r.bottom + margin;
    if (!withinExpanded) continue;

    // Prefer direct hits over margin hits, and smaller specific elements
    const directHit =
      centerX >= r.left &&
      centerX <= r.right &&
      centerY >= r.top &&
      centerY <= r.bottom;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dist = Math.hypot(centerX - cx, centerY - cy) - (directHit ? 1000 : 0);

    if (dist < bestDist) {
      bestDist = dist;
      bestEl = el;
    }
  }

  return bestEl;
}

/**
 * Viewport-space touch-draggable flying robot companion with:
 * - smooth requestAnimationFrame damped-spring translate3d flight
 * - velocity-based banking tilt (-18deg..18deg)
 * - real coordinate-tracked emerald gravity-smoke wake trail
 * - smart drop detection onto Step 01/02/03, Starter Prompt, or any Bento Tool Card
 */
export function HelmCompanion({
  stage,
  isBuildView,
  swoopNonce = 0,
  celebrating = false,
  onDismiss,
  onAskHelm,
}: HelmCompanionProps) {
  const [wakeParticles, setWakeParticles] = useState<WakeParticle[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [dropInspection, setDropInspection] = useState<DropInspection | null>(null);
  const [bubbleOnLeft, setBubbleOnLeft] = useState(true);
  const [bubbleVisible, setBubbleVisible] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const podTiltRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<{ x: number; y: number }>({ x: 260, y: 260 });
  const targetRef = useRef<{ x: number; y: number }>({ x: 260, y: 260 });
  const tiltRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const pointerOffsetRef = useRef<{ x: number; y: number }>({ x: HALF_POD, y: HALF_POD });
  const pointerStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceRef = useRef<number>(0);
  const lastParticleTimeRef = useRef<number>(0);
  const lastParticlePosRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });
  const particleIdRef = useRef<number>(0);
  const particleTimersRef = useRef<number[]>([]);
  const arcOffsetRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);
  const initializedRef = useRef<boolean>(false);
  const stageRef = useRef<HelmGuideStage>(stage);
  const isBuildViewRef = useRef<boolean>(isBuildView);
  const dropInspectionRef = useRef<DropInspection | null>(null);

  stageRef.current = stage;
  isBuildViewRef.current = isBuildView;
  dropInspectionRef.current = dropInspection;

  const spawnParticle = useCallback((centerX: number, centerY: number) => {
    if (reducedMotionRef.current) return;
    const now = performance.now();
    if (now - lastParticleTimeRef.current < PARTICLE_INTERVAL_MS) return;
    if (
      Math.hypot(
        centerX - lastParticlePosRef.current.x,
        centerY - lastParticlePosRef.current.y
      ) < 3
    ) {
      return;
    }

    lastParticleTimeRef.current = now;
    lastParticlePosRef.current = { x: centerX, y: centerY };
    const id = ++particleIdRef.current;

    setWakeParticles((prev) => {
      const next = [...prev, { id, x: centerX, y: centerY }];
      return next.length > MAX_PARTICLES ? next.slice(-MAX_PARTICLES) : next;
    });

    const timer = window.setTimeout(() => {
      setWakeParticles((prev) => prev.filter((p) => p.id !== id));
    }, PARTICLE_LIFETIME_MS);
    particleTimersRef.current.push(timer);
  }, []);

  const applyTransform = useCallback((x: number, y: number, tiltDeg: number) => {
    if (containerRef.current) {
      containerRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    if (podTiltRef.current) {
      podTiltRef.current.style.transform = `rotate(${tiltDeg.toFixed(1)}deg)`;
    }
  }, []);

  // Refresh autonomous target on stage / view / scroll / resize
  const syncTargetFromStage = useCallback(
    (snap = false) => {
      if (draggingRef.current) return;

      let nextTarget: { x: number; y: number };
      const dropped = dropInspectionRef.current;
      if (dropped) {
        const el = document.querySelector<HTMLElement>(
          `[data-helm-target="${dropped.targetKey}"]`
        );
        if (el) {
          const r = el.getBoundingClientRect();
          nextTarget = getSafeTargetPos(
            r.right - POD_SIZE - 8,
            r.top + Math.min(24, Math.max(8, r.height / 2 - HALF_POD))
          );
        } else {
          setDropInspection(null);
          nextTarget = computeStageAnchor(stageRef.current, isBuildViewRef.current);
        }
      } else {
        nextTarget = computeStageAnchor(stageRef.current, isBuildViewRef.current);
      }

      targetRef.current = nextTarget;
      setBubbleOnLeft(nextTarget.x > (typeof window !== 'undefined' ? window.innerWidth * 0.42 : 160));

      if (snap || reducedMotionRef.current || !initializedRef.current) {
        initializedRef.current = true;
        posRef.current = { ...nextTarget };
        tiltRef.current = 0;
        applyTransform(nextTarget.x, nextTarget.y, 0);
      }
    },
    [applyTransform]
  );

  // Detect prefers-reduced-motion & run smooth 120fps damped-spring rAF loop
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onMqChange);

    syncTargetFromStage(true);

    let rafId = 0;
    const tick = () => {
      if (!draggingRef.current) {
        const dx = targetRef.current.x - posRef.current.x;
        const dy = targetRef.current.y - posRef.current.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.35 || Math.abs(tiltRef.current) > 0.2 || Math.abs(arcOffsetRef.current) > 0.4) {
          if (reducedMotionRef.current) {
            posRef.current.x = targetRef.current.x;
            posRef.current.y = targetRef.current.y;
            tiltRef.current = 0;
            arcOffsetRef.current = 0;
          } else {
            // Curved arc impulse decays smoothly into the damped spring
            const stepX = dx * 0.14 + arcOffsetRef.current * 0.12;
            const stepY = dy * 0.14;
            posRef.current.x += stepX;
            posRef.current.y += stepY;
            arcOffsetRef.current *= 0.86;

            const desiredTilt = clamp(stepX * 0.65, -18, 18);
            tiltRef.current += (desiredTilt - tiltRef.current) * 0.22;

            if (dist > 2.5) {
              spawnParticle(
                posRef.current.x + HALF_POD,
                posRef.current.y + HALF_POD
              );
            }
          }
          applyTransform(posRef.current.x, posRef.current.y, tiltRef.current);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const onScrollOrResize = () => syncTargetFromStage(false);
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      mq.removeEventListener?.('change', onMqChange);
      particleTimersRef.current.forEach((t) => window.clearTimeout(t));
      particleTimersRef.current = [];
    };
  }, [applyTransform, spawnParticle, syncTargetFromStage]);

  // Clear drop inspection and fly smoothly when workflow stage changes
  useEffect(() => {
    setDropInspection(null);
    setBubbleVisible(stage !== 'quiet');
    const id = window.requestAnimationFrame(() => {
      arcOffsetRef.current = stage === 'quiet' ? 10 : -14;
      syncTargetFromStage(false);
    });
    return () => window.cancelAnimationFrame(id);
  }, [stage, isBuildView, syncTargetFromStage]);

  // Curved swoop arc when Shuffle / New Stack fires
  useEffect(() => {
    if (swoopNonce <= 0) return;
    setDropInspection(null);
    arcOffsetRef.current = -36;
    const id = window.requestAnimationFrame(() => {
      syncTargetFromStage(false);
    });
    return () => window.cancelAnimationFrame(id);
  }, [swoopNonce, syncTargetFromStage]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    dragDistanceRef.current = 0;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    pointerOffsetRef.current = {
      x: e.clientX - posRef.current.x,
      y: e.clientY - posRef.current.y,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    const prevX = posRef.current.x;
    const nextX = clamp(
      e.clientX - pointerOffsetRef.current.x,
      6,
      window.innerWidth - POD_SIZE - 6
    );
    const nextY = clamp(
      e.clientY - pointerOffsetRef.current.y,
      6,
      window.innerHeight - POD_SIZE - 6
    );
    const dx = nextX - prevX;
    dragDistanceRef.current = Math.max(
      dragDistanceRef.current,
      Math.hypot(e.clientX - pointerStartRef.current.x, e.clientY - pointerStartRef.current.y)
    );

    const bankTilt = clamp(dx * 0.6, -18, 18);
    posRef.current = { x: nextX, y: nextY };
    tiltRef.current = bankTilt;
    applyTransform(nextX, nextY, bankTilt);
    setBubbleOnLeft(nextX > window.innerWidth * 0.42);
    spawnParticle(nextX + HALF_POD, nextY + HALF_POD);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    // Quick tap (< 6px drag) opens Ask Helm sheet
    if (dragDistanceRef.current < 6) {
      triggerHaptic();
      onAskHelm();
      return;
    }

    // Smart context drop detection onto Step 01/02/03, Starter Prompt, or any ToolCard
    const centerX = posRef.current.x + HALF_POD;
    const centerY = posRef.current.y + HALF_POD;
    const hitEl = findDropTarget(centerX, centerY);

    if (hitEl && hitEl.dataset.helmTarget) {
      triggerHaptic();
      const r = hitEl.getBoundingClientRect();
      const explanation = buildDropExplanation(hitEl);
      const snapPos = getSafeTargetPos(
        r.right - POD_SIZE - 8,
        r.top + Math.min(24, Math.max(8, r.height / 2 - HALF_POD))
      );
      targetRef.current = snapPos;
      setBubbleOnLeft(snapPos.x > window.innerWidth * 0.42);
      setBubbleVisible(true);
      setDropInspection({
        targetKey: hitEl.dataset.helmTarget,
        title: explanation.title,
        text: explanation.text,
        anchorX: snapPos.x,
        anchorY: snapPos.y,
      });
      return;
    }

    // Released in open space → gently arc back to active step (or quiet edge)
    setDropInspection(null);
    arcOffsetRef.current = -18;
    syncTargetFromStage(false);
  };

  const activeWhisper = dropInspection
    ? { title: dropInspection.title, text: dropInspection.text }
    : isBuildView && stage !== 'quiet' && bubbleVisible
      ? { title: undefined, text: STAGE_WHISPERS[stage] }
      : null;

  return (
    <>
      {/* Real Coordinate-Tracked Gravity-Smoke Trail */}
      {wakeParticles.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="helm-smoke-particle h-[18px] w-[18px]"
          style={{ left: p.x, top: p.y }}
        />
      ))}

      {/* Viewport-Space Flying Robot Pod */}
      <div
        ref={containerRef}
        className="pointer-events-none fixed left-0 top-0 z-40 h-[40px] w-[40px] will-change-transform"
        style={{ transform: 'translate3d(260px, 260px, 0)' }}
      >
        {/* Plain-English Whisper / Drop-Explanation Bubble */}
        {activeWhisper && !isDragging && (
          <div
            role="status"
            aria-live="polite"
            className={`nexus-liquid-nav pointer-events-auto absolute top-1/2 flex w-[212px] -translate-y-1/2 items-start gap-2 rounded-2xl border border-emerald-400/35 bg-[#09100E]/94 px-2.5 py-2 text-left shadow-[0_12px_30px_rgba(0,0,0,0.58)] sm:w-[244px] ${
              bubbleOnLeft ? 'right-[48px]' : 'left-[48px]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              {activeWhisper.title && (
                <p className="truncate font-display text-[11.5px] font-semibold text-emerald-200">
                  {activeWhisper.title}
                </p>
              )}
              <p className="text-[11px] leading-[1.36] text-[#E6EFEC]">
                {activeWhisper.text}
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
                setDropInspection(null);
                setBubbleVisible(false);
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

        {/* Velocity-Banking + Zero-G Floating Robot Pod */}
        <div ref={podTiltRef} className="h-[40px] w-[40px] will-change-transform">
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            aria-label="Helm — drag onto any step or tool to explain it, or tap to ask Helm"
            title="Drag onto a step/tool or tap to Ask Helm"
            style={{ touchAction: 'none' }}
            className={`nexus-liquid-nav pointer-events-auto inline-flex h-[40px] w-[40px] cursor-grab select-none items-center justify-center rounded-full border border-emerald-400/50 shadow-[0_8px_24px_rgba(16,185,129,0.38)] hover:border-emerald-300/80 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              isDragging ? 'scale-110 border-emerald-300/90' : 'helm-zero-g'
            }`}
          >
            <GhostMascot
              size={25}
              idle={!isDragging && !celebrating}
              hopping={isDragging}
              celebrating={celebrating}
            />
          </button>
        </div>
      </div>
    </>
  );
}
