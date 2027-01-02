import { ArrowUpRight, RefreshCw, X } from 'lucide-react';
import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';
import { buildPromptLaunchUrl } from '../utils/promptLinks';
import { getLimitNote, getVerifiedDate } from '../utils/toolTrust';
import { GhostMascot } from './BrandLogo';

export type HelmGuideStage = 'prompt' | 'step1' | 'step2' | 'step3' | 'quiet';

interface RadarRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  age: number;
  life: number;
  bright?: boolean;
}

interface GravityDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
}

interface XRayTarget {
  model: RadarModel;
  stepIndex?: number;
}

interface HelmCompanionProps {
  stage: HelmGuideStage;
  isBuildView: boolean;
  allModels: RadarModel[];
  activePrompt?: string;
  swoopNonce?: number;
  celebrating?: boolean;
  onDismiss: () => void;
  onAskHelm: () => void;
  onSwapZeroLoginAlt: (model: RadarModel, stepIndex?: number) => RadarModel | null;
  onLaunchWithPrompt: (model: RadarModel, prompt: string, prefilled: boolean) => void;
}

const POD_SIZE = 42;
const HALF_POD = POD_SIZE / 2;
const INTRO_STORAGE_KEY = 'helm_intro_hint_dismissed_v1';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getClampedViewportPos(x: number, y: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x, y };
  const pad = 16;
  const bottomSafe = 90;
  return {
    x: clamp(x, pad, Math.max(pad, window.innerWidth - POD_SIZE - pad)),
    y: clamp(y, pad, Math.max(pad, window.innerHeight - POD_SIZE - bottomSafe)),
  };
}

function getInitialStageAnchor(isBuildView: boolean): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 260, y: 260 };
  if (isBuildView) {
    const promptEl = document.querySelector<HTMLElement>('[data-helm-target="prompt"]');
    if (promptEl) {
      const r = promptEl.getBoundingClientRect();
      return getClampedViewportPos(r.right - POD_SIZE - 8, r.top + 8);
    }
    const cardEl = document.querySelector<HTMLElement>('[data-helm-card="true"]');
    if (cardEl) {
      const r = cardEl.getBoundingClientRect();
      return getClampedViewportPos(r.right - POD_SIZE - 10, r.top + 190);
    }
  }
  return getClampedViewportPos(window.innerWidth - POD_SIZE - 16, 72);
}

function findDroppedToolEl(
  centerX: number,
  centerY: number
): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-helm-tool-id]')
  );
  let bestEl: HTMLElement | null = null;
  let bestDist = Infinity;
  const margin = 44;

  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const within =
      centerX >= r.left - margin &&
      centerX <= r.right + margin &&
      centerY >= r.top - margin &&
      centerY <= r.bottom + margin;
    if (!within) continue;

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
 * 120fps Canvas Radar-Wake + Drag-and-Stay Agentic Helm Companion.
 * - Authentic freeainexus white-and-emerald GhostMascot with velocity eye-tracking core
 * - Velocity banking tilt + squash-and-stretch
 * - Full-screen transparent <canvas> expanding radar rings & gravity dust (auto-pauses at 0% CPU when idle)
 * - True drag-and-stay positioning (zero snap-back)
 * - Drop-to-Scan Agentic X-Ray Lens with 1-tap Swap Zero-Login Alt & Launch with Prompt
 */
export function HelmCompanion({
  stage,
  isBuildView,
  allModels,
  activePrompt = '',
  swoopNonce = 0,
  celebrating = false,
  onDismiss,
  onAskHelm,
  onSwapZeroLoginAlt,
  onLaunchWithPrompt,
}: HelmCompanionProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [showIntroHint, setShowIntroHint] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(INTRO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [xrayTarget, setXrayTarget] = useState<XRayTarget | null>(null);
  const [xrayStatus, setXrayStatus] = useState<string | null>(null);
  const [panelOnLeft, setPanelOnLeft] = useState(true);
  const [panelFlipUp, setPanelFlipUp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const podTiltRef = useRef<HTMLDivElement>(null);
  const visorRef = useRef<SVGGElement>(null);

  const posRef = useRef({ x: 260, y: 240 });
  const targetRef = useRef({ x: 260, y: 240 });
  const velRef = useRef({ x: 0, y: 0 });
  const tiltRef = useRef(0);
  const scaleRef = useRef({ x: 1, y: 1 });
  const eyeRef = useRef({ x: 0, y: 0 });

  const draggingRef = useRef(false);
  const userParkedRef = useRef(false);
  const pointerOffsetRef = useRef({ x: HALF_POD, y: HALF_POD });
  const pointerStartRef = useRef({ x: 0, y: 0 });
  const dragDistRef = useRef(0);

  const ringsRef = useRef<RadarRing[]>([]);
  const dustRef = useRef<GravityDust[]>([]);
  const lastSpawnPosRef = useRef({ x: -999, y: -999 });
  const lastSpawnTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const initializedRef = useRef(false);
  const canvasSizeRef = useRef({ w: 0, h: 0, dpr: 1 });

  const dismissIntro = useCallback(() => {
    setShowIntroHint(false);
    try {
      window.localStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const updatePanelSide = useCallback((x: number, y: number) => {
    if (typeof window === 'undefined') return;
    setPanelOnLeft(x > window.innerWidth * 0.44);
    setPanelFlipUp(y > window.innerHeight * 0.62);
  }, []);

  const applyPodTransforms = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.style.transform = `translate3d(${posRef.current.x.toFixed(1)}px, ${posRef.current.y.toFixed(1)}px, 0)`;
    }
    if (podTiltRef.current) {
      podTiltRef.current.style.transform = `rotate(${tiltRef.current.toFixed(1)}deg) scale(${scaleRef.current.x.toFixed(3)}, ${scaleRef.current.y.toFixed(3)})`;
    }
    if (visorRef.current) {
      visorRef.current.style.transform = `translate(${eyeRef.current.x.toFixed(2)}px, ${eyeRef.current.y.toFixed(2)}px)`;
    }
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvasSizeRef.current = { w, h, dpr };
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }, []);

  const spawnWake = useCallback((cx: number, cy: number, force = false) => {
    if (reducedMotionRef.current) return;
    const now = performance.now();
    const moved = Math.hypot(cx - lastSpawnPosRef.current.x, cy - lastSpawnPosRef.current.y);
    if (!force && (now - lastSpawnTimeRef.current < 24 || moved < 3)) return;

    lastSpawnTimeRef.current = now;
    lastSpawnPosRef.current = { x: cx, y: cy };

    if (ringsRef.current.length < 28) {
      ringsRef.current.push({
        x: cx,
        y: cy,
        r: 12,
        maxR: force ? 68 : 48,
        age: 0,
        life: 650,
        bright: force,
      });
    }

    const dustCount = force ? 8 : 3;
    for (let i = 0; i < dustCount; i++) {
      if (dustRef.current.length >= 90) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = force ? 1.4 + Math.random() * 2.2 : 0.35 + Math.random() * 0.9;
      dustRef.current.push({
        x: cx + (Math.random() - 0.5) * 10,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: force ? 2.4 + Math.random() * 2 : 1.5 + Math.random() * 1.8,
        age: 0,
        life: 520 + Math.random() * 200,
      });
    }
  }, []);

  const emitScanBurst = useCallback(
    (cx: number, cy: number) => {
      if (reducedMotionRef.current) return;
      spawnWake(cx, cy, true);
      ringsRef.current.push({
        x: cx,
        y: cy,
        r: 18,
        maxR: 96,
        age: -85,
        life: 700,
        bright: true,
      });
    },
    [spawnWake]
  );

  // Self-pausing 120fps canvas + spring physics engine (0% CPU when idle!)
  const startEngine = useCallback(() => {
    if (rafRef.current !== null || typeof window === 'undefined') return;
    lastFrameTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      let active = false;

      if (!draggingRef.current) {
        const dx = targetRef.current.x - posRef.current.x;
        const dy = targetRef.current.y - posRef.current.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.3) {
          active = true;
          if (reducedMotionRef.current) {
            posRef.current.x = targetRef.current.x;
            posRef.current.y = targetRef.current.y;
            velRef.current = { x: 0, y: 0 };
          } else {
            const ease = 1 - Math.pow(0.84, dt / 16.67);
            const stepX = dx * ease;
            const stepY = dy * ease;
            posRef.current.x += stepX;
            posRef.current.y += stepY;
            velRef.current = { x: stepX, y: stepY };
            if (dist > 2) {
              spawnWake(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
            }
          }
        } else {
          velRef.current.x *= 0.72;
          velRef.current.y *= 0.72;
        }
      } else {
        active = true;
      }

      // Organic banking tilt + squash-and-stretch + living emerald eye tracking
      const speed = Math.hypot(velRef.current.x, velRef.current.y);
      const targetTilt = clamp(velRef.current.x * 1.15, -18, 18);
      const stretch = reducedMotionRef.current ? 0 : clamp(speed * 0.012, 0, 0.12);
      const targetSx = 1 + stretch;
      const targetSy = 1 - stretch * 0.65;
      const targetEyeX = clamp(velRef.current.x * 0.38, -2.5, 2.5);
      const targetEyeY = clamp(velRef.current.y * 0.38, -2.5, 2.5);

      tiltRef.current += (targetTilt - tiltRef.current) * 0.22;
      scaleRef.current.x += (targetSx - scaleRef.current.x) * 0.22;
      scaleRef.current.y += (targetSy - scaleRef.current.y) * 0.22;
      eyeRef.current.x += (targetEyeX - eyeRef.current.x) * 0.25;
      eyeRef.current.y += (targetEyeY - eyeRef.current.y) * 0.25;

      if (
        Math.abs(tiltRef.current) > 0.12 ||
        Math.abs(scaleRef.current.x - 1) > 0.005 ||
        Math.abs(eyeRef.current.x) > 0.06 ||
        Math.abs(eyeRef.current.y) > 0.06
      ) {
        active = true;
      }

      applyPodTransforms();

      // Draw expanding emerald sonar rings & glowing gravity dust on <canvas>
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const { w, h, dpr } = canvasSizeRef.current;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Rings
        const nextRings: RadarRing[] = [];
        for (const ring of ringsRef.current) {
          ring.age += dt;
          if (ring.age < 0) {
            nextRings.push(ring);
            active = true;
            continue;
          }
          if (ring.age >= ring.life) continue;
          active = true;
          const p = ring.age / ring.life;
          const eased = 1 - Math.pow(1 - p, 3);
          const radius = ring.r + (ring.maxR - ring.r) * eased;
          const alpha = (1 - p) * (ring.bright ? 0.8 : 0.48);

          ctx.beginPath();
          ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = ring.bright
            ? `rgba(110, 231, 183, ${alpha.toFixed(3)})`
            : `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
          ctx.lineWidth = ring.bright ? 2.2 : 1.4;
          ctx.stroke();

          if (ring.bright) {
            ctx.fillStyle = `rgba(16, 185, 129, ${(alpha * 0.14).toFixed(3)})`;
            ctx.fill();
          }
          nextRings.push(ring);
        }
        ringsRef.current = nextRings;

        // Gravity dust particles
        const nextDust: GravityDust[] = [];
        for (const d of dustRef.current) {
          d.age += dt;
          if (d.age >= d.life) continue;
          active = true;
          d.x += d.vx * (dt / 16.67);
          d.y += d.vy * (dt / 16.67);
          d.vx *= 0.94;
          d.vy *= 0.94;
          const p = d.age / d.life;
          const alpha = (1 - p) * 0.72;
          const sz = Math.max(0.4, d.size * (1 - p * 0.6));

          ctx.beginPath();
          ctx.arc(d.x, d.y, sz, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
          ctx.fill();
          nextDust.push(d);
        }
        dustRef.current = nextDust;
      }

      if (active) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        tiltRef.current = 0;
        scaleRef.current = { x: 1, y: 1 };
        eyeRef.current = { x: 0, y: 0 };
        applyPodTransforms();
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyPodTransforms, spawnWake]);

  // Mount: initialize DPR canvas, reduced-motion listener, initial position
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onMq);

    resizeCanvas();

    if (!initializedRef.current) {
      initializedRef.current = true;
      const startPos = getInitialStageAnchor(isBuildView);
      posRef.current = { ...startPos };
      targetRef.current = { ...startPos };
      updatePanelSide(startPos.x, startPos.y);
      applyPodTransforms();
    }

    const onResize = () => {
      resizeCanvas();
      const clamped = getClampedViewportPos(posRef.current.x, posRef.current.y);
      posRef.current = clamped;
      targetRef.current = clamped;
      updatePanelSide(clamped.x, clamped.y);
      applyPodTransforms();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener?.('change', onMq);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyPodTransforms, isBuildView, resizeCanvas, updatePanelSide]);

  // On Shuffle / New Stack swoop (only if user hasn't manually parked him!)
  useEffect(() => {
    if (swoopNonce <= 0 || userParkedRef.current) return;
    const nextAnchor = getInitialStageAnchor(isBuildView);
    targetRef.current = nextAnchor;
    updatePanelSide(nextAnchor.x, nextAnchor.y);
    emitScanBurst(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
    startEngine();
  }, [emitScanBurst, isBuildView, startEngine, swoopNonce, updatePanelSide]);

  // Subtle ambient eye glance toward pointer while resting
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPointerLook = (e: PointerEvent) => {
      if (draggingRef.current || reducedMotionRef.current) return;
      const cx = posRef.current.x + HALF_POD;
      const cy = posRef.current.y + HALF_POD;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 260) {
        eyeRef.current.x = clamp((dx / dist) * 2.2, -2.5, 2.5);
        eyeRef.current.y = clamp((dy / dist) * 2.2, -2.5, 2.5);
        if (visorRef.current) {
          visorRef.current.style.transform = `translate(${eyeRef.current.x.toFixed(2)}px, ${eyeRef.current.y.toFixed(2)}px)`;
        }
      }
    };
    window.addEventListener('pointermove', onPointerLook, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerLook);
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    setXrayStatus(null);
    dragDistRef.current = 0;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    pointerOffsetRef.current = {
      x: e.clientX - posRef.current.x,
      y: e.clientY - posRef.current.y,
    };
    startEngine();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    const prevX = posRef.current.x;
    const prevY = posRef.current.y;
    const nextPos = getClampedViewportPos(
      e.clientX - pointerOffsetRef.current.x,
      e.clientY - pointerOffsetRef.current.y
    );

    const dx = nextPos.x - prevX;
    const dy = nextPos.y - prevY;
    dragDistRef.current = Math.max(
      dragDistRef.current,
      Math.hypot(e.clientX - pointerStartRef.current.x, e.clientY - pointerStartRef.current.y)
    );

    posRef.current = nextPos;
    targetRef.current = nextPos;
    velRef.current = { x: dx, y: dy };
    spawnWake(nextPos.x + HALF_POD, nextPos.y + HALF_POD);
    startEngine();
  };

  const finishDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    // Quick tap (< 6px) opens Ask Helm Lens
    if (dragDistRef.current < 6) {
      dismissIntro();
      triggerHaptic();
      onAskHelm();
      return;
    }

    // TRUE DRAG-AND-STAY: park smoothly right where the user dropped Helm
    dismissIntro();
    userParkedRef.current = true;
    const parkedPos = getClampedViewportPos(posRef.current.x, posRef.current.y);
    targetRef.current = parkedPos;
    updatePanelSide(parkedPos.x, parkedPos.y);

    // Drop-to-Scan Agentic X-Ray Lens check
    const cx = parkedPos.x + HALF_POD;
    const cy = parkedPos.y + HALF_POD;
    const hitEl = findDroppedToolEl(cx, cy);
    if (hitEl) {
      const toolId = hitEl.dataset.helmToolId;
      const model = allModels.find((m) => m.id === toolId);
      if (model) {
        triggerHaptic();
        const stepIdxAttr = hitEl.dataset.helmStepIndex;
        const stepIndex =
          stepIdxAttr !== undefined ? Number(stepIdxAttr) : undefined;
        emitScanBurst(cx, cy);
        setXrayTarget({ model, stepIndex });
        setXrayStatus(null);
        startEngine();
        return;
      }
    }

    // Released in open space: keep parked cleanly with a soft settle pulse
    setXrayTarget(null);
    spawnWake(cx, cy, true);
    startEngine();
  };

  const handleSwapZeroLoginClick = () => {
    if (!xrayTarget) return;
    triggerHaptic();
    const swapped = onSwapZeroLoginAlt(xrayTarget.model, xrayTarget.stepIndex);
    if (swapped) {
      emitScanBurst(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
      startEngine();
      setXrayTarget({ ...xrayTarget, model: swapped });
      setXrayStatus(`Swapped → ${swapped.name} (No Sign-Up)`);
    } else {
      setXrayStatus('Already the best zero-login match.');
    }
  };

  const handleLaunchClick = () => {
    if (!xrayTarget) return;
    triggerHaptic();
    const launch = buildPromptLaunchUrl(xrayTarget.model, activePrompt);
    onLaunchWithPrompt(xrayTarget.model, activePrompt, launch.prefilled);
    emitScanBurst(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
    startEngine();
    setXrayStatus(
      launch.prefilled ? '✓ Launched with Prompt' : '✓ Prompt Copied & Opened'
    );
  };

  const xrayLaunchInfo = xrayTarget
    ? buildPromptLaunchUrl(xrayTarget.model, activePrompt)
    : null;

  return (
    <>
      {/* 120fps Transparent HTML5 <canvas> Radar-Wave & Gravity-Dust Overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />

      {/* Viewport-Space Touch-Draggable Flying Robot Pod */}
      <div
        ref={containerRef}
        className="pointer-events-none fixed left-0 top-0 z-40 h-[42px] w-[42px] will-change-transform"
        style={{ transform: 'translate3d(260px, 240px, 0)' }}
      >
        {/* First-Visit Non-Blocking Hint Pill */}
        {showIntroHint && !xrayTarget && !isDragging && stage !== 'quiet' && (
          <div
            role="status"
            className={`nexus-liquid-nav pointer-events-auto absolute top-1/2 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-emerald-400/35 bg-[#09100E]/92 px-3 py-1.5 text-[11px] font-medium text-[#E6EFEC] shadow-[0_10px_28px_rgba(0,0,0,0.55)] ${
              panelOnLeft ? 'right-[50px]' : 'left-[50px]'
            }`}
          >
            <span>Drag me onto any tool • Tap to ask</span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                dismissIntro();
                onDismiss();
              }}
              aria-label="Dismiss Helm hint"
              className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[#8FA199] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Drop-to-Scan Agentic X-Ray Lens tethered beside Helm */}
        {xrayTarget && !isDragging && (
          <div
            role="dialog"
            aria-label={`Helm X-Ray Lens for ${xrayTarget.model.name}`}
            className={`nexus-liquid-nav pointer-events-auto absolute w-[252px] rounded-2xl border border-emerald-400/40 bg-[#080F0C]/95 p-3 text-left shadow-[0_18px_46px_rgba(0,0,0,0.7)] sm:w-[272px] ${
              panelOnLeft ? 'right-[50px]' : 'left-[50px]'
            } ${panelFlipUp ? 'bottom-0' : 'top-0'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                  {xrayTarget.stepIndex !== undefined
                    ? `X-Ray · Step 0${xrayTarget.stepIndex + 1}`
                    : 'Helm X-Ray Lens'}
                </p>
                <h3 className="truncate font-display text-[14.5px] font-semibold text-[#F4F7F5]">
                  {xrayTarget.model.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setXrayTarget(null)}
                aria-label="Close X-Ray Lens"
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#9BA8A2] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-1.5 text-[11.5px] leading-snug text-[#D7E2DE]">
              {xrayTarget.model.purpose}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-emerald-300/95">
              {xrayTarget.model.noSignup && (
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold">
                  No Sign-Up
                </span>
              )}
              <span>{getLimitNote(xrayTarget.model)}</span>
              <span className="text-white/25">·</span>
              <span className="text-[#8FA199]">
                Verified {getVerifiedDate(xrayTarget.model)}
              </span>
            </div>

            {xrayStatus && (
              <p className="mt-2 rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-2 py-1 text-[10.5px] font-medium text-emerald-200">
                {xrayStatus}
              </p>
            )}

            <div className="mt-2.5 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleSwapZeroLoginClick}
                className="nexus-tactile inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/14 px-2.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Swap Zero-Login Alt</span>
              </button>

              <a
                href={xrayLaunchInfo?.url || xrayTarget.model.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLaunchClick}
                className="nexus-tactile inline-flex h-8 w-full items-center justify-center gap-1 rounded-xl bg-[#10B981] px-2.5 text-[11.5px] font-semibold text-[#050807] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <span>Launch with Prompt</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* Velocity-Banking + Squash-and-Stretch Pod */}
        <div ref={podTiltRef} className="h-[42px] w-[42px] will-change-transform">
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            aria-label="Helm — drag onto any tool to X-Ray scan, or tap to open Ask Helm Lens"
            title="Drag onto any tool • Tap to ask"
            style={{ touchAction: 'none' }}
            className={`nexus-liquid-nav pointer-events-auto inline-flex h-[42px] w-[42px] cursor-grab select-none items-center justify-center rounded-full border border-emerald-400/55 shadow-[0_10px_28px_rgba(16,185,129,0.42)] hover:border-emerald-300/85 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              isDragging ? 'border-emerald-300/95' : 'helm-zero-g'
            }`}
          >
            <GhostMascot
              size={26}
              visorRef={visorRef}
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
