import { ArrowUpRight, Braces, Copy, Play, Plus, RefreshCw, X } from 'lucide-react';
import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { SavedLoadout } from '../hooks/useSavedStack';
import { RadarModel } from '../types/radar';
import { DynamicLoadout } from '../utils/loadoutBuilder';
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

type XRayState =
  | { kind: 'tool'; model: RadarModel; stepIndex?: number; isRescueBackup?: boolean }
  | { kind: 'limit-pill'; name: string; explanation: string; altIds: string[] }
  | { kind: 'stack-summary'; loadout: DynamicLoadout }
  | { kind: 'saved-stack'; saved: SavedLoadout };

interface HelmCompanionProps {
  activeTab: 'build' | 'rescue' | 'index' | 'saved';
  stage: HelmGuideStage;
  isBuildView: boolean;
  allModels: RadarModel[];
  activeLoadout: DynamicLoadout | null;
  savedLoadouts: SavedLoadout[];
  activePrompt?: string;
  swoopNonce?: number;
  celebrating?: boolean;
  onDismiss: () => void;
  onAskHelm: () => void;
  onSwapZeroLoginAlt: (model: RadarModel, stepIndex?: number) => RadarModel | null;
  onLaunchWithPrompt: (model: RadarModel, prompt: string, prefilled: boolean) => void;
  onAddToolToBuild: (model: RadarModel) => void;
  onLoadSavedLoadout: (saved: SavedLoadout) => void;
  onCopySavedAgentJson: (saved: SavedLoadout) => Promise<void>;
  onMakeStackNoSignup: () => void;
  onCopyPrompt: (text: string, customToast?: string) => Promise<void>;
}

const POD_SIZE = 42;
const HALF_POD = POD_SIZE / 2;
const LENS_GAP = 14;
const INTRO_STORAGE_KEY = 'helm_intro_hint_dismissed_v1';

const LIMIT_PILL_INFO: Record<string, { explanation: string; altIds: string[] }> = {
  Claude: {
    explanation:
      'Claude Free: Rolling 5-hour message cap — switch to DeepSeek Chat or Duck.ai for unlimited free chat.',
    altIds: ['deepseek-chat', 'duck-ai'],
  },
  ChatGPT: {
    explanation:
      'ChatGPT Free: Throttled flagship turns and file limits — hop to Duck.ai (no login) or DeepSeek Chat.',
    altIds: ['duck-ai', 'deepseek-chat'],
  },
  Midjourney: {
    explanation:
      'Midjourney: Paid-only subscription — use Google Whisk / ImageFX, Ideogram, or Microsoft Designer for $0.',
    altIds: ['google-whisk-imagefx', 'ideogram-free'],
  },
  Cursor: {
    explanation:
      'Cursor: Tight free agent quota — switch to Freebuff or Cline + OpenRouter (:free) with zero card.',
    altIds: ['freebuff', 'cline-openrouter-free'],
  },
  Perplexity: {
    explanation:
      'Perplexity Free: Limited Pro searches every 4 hours — pair with Duck.ai, NotebookLM, or Elicit.',
    altIds: ['duck-ai', 'notebooklm'],
  },
  Suno: {
    explanation:
      'Suno Free: Daily credit reset cap — bounce to Riffusion, Udio, or Audacity OpenVINO locally.',
    altIds: ['riffusion', 'audacity-openvino'],
  },
};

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

/**
 * Clean, non-overlapping default resting perch at x: viewportRight - 36, y: 118
 * so Helm never covers card titles like "Turn Any PDF into a Cited Podcast".
 */
function getTabDefaultPerch(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 260, y: 118 };
  return getClampedViewportPos(window.innerWidth - 36 - HALF_POD, 118);
}

function findDroppedScanTarget(
  centerX: number,
  centerY: number
): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-helm-tool-id], [data-helm-limit-target], [data-helm-stack-summary], [data-helm-saved-id]'
    )
  );
  let bestEl: HTMLElement | null = null;
  let bestDist = Infinity;
  const margin = 42;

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
    // Prefer direct hits and smaller specific targets (steps / pills over whole cards)
    const sizePenalty = Math.min(200, (r.width * r.height) / 1500);
    const dist =
      Math.hypot(centerX - cx, centerY - cy) + sizePenalty - (directHit ? 1000 : 0);

    if (dist < bestDist) {
      bestDist = dist;
      bestEl = el;
    }
  }

  return bestEl;
}

/**
 * 120fps Canvas Radar-Wake + Zero-Clip X-Ray Lens + Universal Drop-to-Scan Helm Companion.
 */
export function HelmCompanion({
  activeTab,
  stage,
  isBuildView,
  allModels,
  activeLoadout,
  savedLoadouts,
  activePrompt = '',
  swoopNonce = 0,
  celebrating = false,
  onDismiss,
  onAskHelm,
  onSwapZeroLoginAlt,
  onLaunchWithPrompt,
  onAddToolToBuild,
  onLoadSavedLoadout,
  onCopySavedAgentJson,
  onMakeStackNoSignup,
  onCopyPrompt,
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
  const [xrayState, setXrayState] = useState<XRayState | null>(null);
  const [xrayStatus, setXrayStatus] = useState<string | null>(null);
  const [lensAnchor, setLensAnchor] = useState<{ x: number; y: number }>({
    x: 260,
    y: 118,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const podTiltRef = useRef<HTMLDivElement>(null);
  const visorRef = useRef<SVGGElement>(null);

  const posRef = useRef({ x: 260, y: 118 });
  const targetRef = useRef({ x: 260, y: 118 });
  const velRef = useRef({ x: 0, y: 0 });
  const tiltRef = useRef(0);
  const scaleRef = useRef({ x: 1, y: 1 });
  const eyeRef = useRef({ x: 0, y: 0 });

  const draggingRef = useRef(false);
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
  const prevTabRef = useRef(activeTab);

  const dismissIntro = useCallback(() => {
    setShowIntroHint(false);
    try {
      window.localStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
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

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const { w, h, dpr } = canvasSizeRef.current;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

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

  // Mount: initialize DPR canvas, reduced-motion listener, clean resting perch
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
      const startPos = getTabDefaultPerch();
      posRef.current = { ...startPos };
      targetRef.current = { ...startPos };
      setLensAnchor(startPos);
      applyPodTransforms();
    }

    const onResize = () => {
      resizeCanvas();
      const clamped = getClampedViewportPos(posRef.current.x, posRef.current.y);
      posRef.current = clamped;
      targetRef.current = clamped;
      setLensAnchor(clamped);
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
  }, [applyPodTransforms, resizeCanvas]);

  // Smart tab-switch resting perch: close open X-Ray Lens and glide to clean top-right perch
  useEffect(() => {
    if (prevTabRef.current === activeTab) return;
    prevTabRef.current = activeTab;
    setXrayState(null);
    setXrayStatus(null);
    const perch = getTabDefaultPerch();
    targetRef.current = perch;
    setLensAnchor(perch);
    startEngine();
  }, [activeTab, startEngine]);

  // Pulse subtly on Shuffle / New Stack swoop
  useEffect(() => {
    if (swoopNonce <= 0 || !isBuildView) return;
    emitScanBurst(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
    startEngine();
  }, [emitScanBurst, isBuildView, startEngine, swoopNonce]);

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

    // True Drag-and-Stay: park smoothly right where dropped
    dismissIntro();
    const parkedPos = getClampedViewportPos(posRef.current.x, posRef.current.y);
    targetRef.current = parkedPos;
    setLensAnchor(parkedPos);

    const cx = parkedPos.x + HALF_POD;
    const cy = parkedPos.y + HALF_POD;
    const hitEl = findDroppedScanTarget(cx, cy);

    if (hitEl) {
      const cardType = hitEl.dataset.helmCardType;

      // 1) Rescue limit pill
      if (hitEl.dataset.helmLimitTarget) {
        const name = hitEl.dataset.helmLimitTarget;
        const info = LIMIT_PILL_INFO[name] || {
          explanation: `${name}: Check the verified $0 backups below for unlimited/no-login alternatives.`,
          altIds: ['deepseek-chat', 'duck-ai'],
        };
        triggerHaptic();
        emitScanBurst(cx, cy);
        setXrayState({ kind: 'limit-pill', name, ...info });
        setXrayStatus(null);
        startEngine();
        return;
      }

      // 2) Build Loadout Card header / whole stack summary
      if (hitEl.dataset.helmStackSummary && activeLoadout) {
        triggerHaptic();
        emitScanBurst(cx, cy);
        setXrayState({ kind: 'stack-summary', loadout: activeLoadout });
        setXrayStatus(null);
        startEngine();
        return;
      }

      // 3) Saved tab stack card
      if (hitEl.dataset.helmSavedId) {
        const saved = savedLoadouts.find((s) => s.id === hitEl.dataset.helmSavedId);
        if (saved) {
          triggerHaptic();
          emitScanBurst(cx, cy);
          setXrayState({ kind: 'saved-stack', saved });
          setXrayStatus(null);
          startEngine();
          return;
        }
      }

      // 4) Any tool card / dense row / Build step / Rescue backup card
      if (hitEl.dataset.helmToolId) {
        const model = allModels.find((m) => m.id === hitEl.dataset.helmToolId);
        if (model) {
          triggerHaptic();
          const stepIdxAttr = hitEl.dataset.helmStepIndex;
          const stepIndex =
            stepIdxAttr !== undefined ? Number(stepIdxAttr) : undefined;
          emitScanBurst(cx, cy);
          setXrayState({
            kind: 'tool',
            model,
            stepIndex,
            isRescueBackup: cardType === 'rescue-backup',
          });
          setXrayStatus(null);
          startEngine();
          return;
        }
      }
    }

    // Released in open space: keep parked cleanly with a soft settle pulse
    setXrayState(null);
    spawnWake(cx, cy, true);
    startEngine();
  };

  // Compute strictly viewport-clamped vertical positioning for X-Ray Lens & hint pill
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const cardWidth = Math.min(340, vw - 32);
  const helmCenterX = lensAnchor.x + HALF_POD;
  const clampedLeft = Math.max(16, Math.min(vw - cardWidth - 16, helmCenterX - cardWidth / 2));
  const showBelow = lensAnchor.y < vh * 0.52;
  const lensStyle = {
    width: `${cardWidth}px`,
    left: `${clampedLeft}px`,
    ...(showBelow
      ? { top: `${lensAnchor.y + POD_SIZE + LENS_GAP}px` }
      : { bottom: `${vh - lensAnchor.y + LENS_GAP}px` }),
  };
  const caretLeft = clamp(helmCenterX - clampedLeft - 7, 18, cardWidth - 32);

  // Also viewport-clamp the first-visit hint pill cleanly
  const hintWidth = Math.min(260, vw - 32);
  const hintLeft = Math.max(16, Math.min(vw - hintWidth - 16, helmCenterX - hintWidth / 2));
  const hintBelow = lensAnchor.y < vh * 0.52;

  const toolLaunchInfo =
    xrayState?.kind === 'tool'
      ? buildPromptLaunchUrl(xrayState.model, activePrompt)
      : null;

  return (
    <>
      {/* 120fps Transparent HTML5 <canvas> Radar-Wave & Gravity-Dust Overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />

      {/* Viewport-Clamped First-Visit Hint Pill */}
      {showIntroHint && !xrayState && !isDragging && stage !== 'quiet' && (
        <div
          role="status"
          style={{
            maxWidth: `${hintWidth}px`,
            left: `${hintLeft}px`,
            ...(hintBelow
              ? { top: `${lensAnchor.y + POD_SIZE + 10}px` }
              : { bottom: `${vh - lensAnchor.y + 10}px` }),
          }}
          className="nexus-liquid-nav pointer-events-auto fixed z-40 flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#09100E]/92 px-3 py-1.5 text-[11px] font-medium text-[#E6EFEC] shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
        >
          <span className="truncate">Drag me onto any tool • Tap to ask</span>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              dismissIntro();
              onDismiss();
            }}
            aria-label="Dismiss Helm hint"
            className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8FA199] hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Zero-Clip Viewport-Clamped Helm X-Ray Lens (above or below Helm with caret) */}
      {xrayState && !isDragging && (
        <div
          role="dialog"
          aria-label="Helm X-Ray Lens"
          style={lensStyle}
          className="nexus-liquid-nav pointer-events-auto fixed z-50 rounded-2xl border border-emerald-400/45 bg-[#080F0C]/96 p-3.5 text-left shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
        >
          {/* Pointer Caret aligned with Helm's horizontal center */}
          <span
            aria-hidden="true"
            style={{ left: `${caretLeft}px` }}
            className={`absolute h-3.5 w-3.5 rotate-45 border-emerald-400/45 bg-[#080F0C] ${
              showBelow
                ? '-top-[7px] border-l border-t'
                : '-bottom-[7px] border-b border-r'
            }`}
          />

          <div className="relative z-10">
            {xrayState.kind === 'tool' && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                      {xrayState.isRescueBackup
                        ? 'Rescue Backup · X-Ray'
                        : xrayState.stepIndex !== undefined
                          ? `X-Ray · Step 0${xrayState.stepIndex + 1}`
                          : 'Helm X-Ray Lens'}
                    </p>
                    <h3 className="truncate font-display text-[15px] font-semibold text-[#F4F7F5]">
                      {xrayState.model.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setXrayState(null)}
                    aria-label="Close X-Ray Lens"
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#9BA8A2] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-1.5 text-[12px] leading-snug text-[#D7E2DE]">
                  {xrayState.isRescueBackup
                    ? `Bypasses rate limits cleanly: ${xrayState.model.purpose}`
                    : xrayState.model.purpose}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-emerald-300/95">
                  {xrayState.model.noSignup && (
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold">
                      No Sign-Up
                    </span>
                  )}
                  <span>{getLimitNote(xrayState.model)}</span>
                  <span className="text-white/25">·</span>
                  <span className="text-[#8FA199]">
                    Verified {getVerifiedDate(xrayState.model)}
                  </span>
                </div>

                {xrayStatus && (
                  <p className="mt-2 rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-2 py-1 text-[10.5px] font-medium text-emerald-200">
                    {xrayStatus}
                  </p>
                )}

                <div className="mt-3 flex gap-2">
                  {xrayState.isRescueBackup ? (
                    <>
                      <a
                        href={xrayState.model.affiliateUrl || xrayState.model.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          triggerHaptic();
                          onLaunchWithPrompt(xrayState.model, activePrompt, false);
                          setXrayStatus('✓ Launched Backup');
                        }}
                        className="nexus-tactile inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-[#10B981] px-2.5 text-[11.5px] font-semibold whitespace-nowrap text-[#050807] hover:bg-emerald-400"
                      >
                        <span>Launch Backup</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onAddToolToBuild(xrayState.model);
                          setXrayState(null);
                        }}
                        className="nexus-tactile inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/14 px-2.5 text-[11px] font-semibold whitespace-nowrap text-emerald-100 hover:bg-emerald-500/24"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Load into Build</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          const swapped = onSwapZeroLoginAlt(
                            xrayState.model,
                            xrayState.stepIndex
                          );
                          if (swapped) {
                            emitScanBurst(posRef.current.x + HALF_POD, posRef.current.y + HALF_POD);
                            startEngine();
                            setXrayState({ ...xrayState, model: swapped });
                            setXrayStatus(`Swapped → ${swapped.name} (No Sign-Up)`);
                          } else {
                            setXrayStatus('Already the best zero-login match.');
                          }
                        }}
                        className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/14 px-2 text-[11px] font-semibold whitespace-nowrap text-emerald-100 hover:bg-emerald-500/24"
                      >
                        <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Zero-Login Alt</span>
                      </button>

                      <a
                        href={toolLaunchInfo?.url || xrayState.model.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          triggerHaptic();
                          onLaunchWithPrompt(
                            xrayState.model,
                            activePrompt,
                            Boolean(toolLaunchInfo?.prefilled)
                          );
                          setXrayStatus(
                            toolLaunchInfo?.prefilled
                              ? '✓ Launched with Prompt'
                              : '✓ Prompt Copied & Opened'
                          );
                        }}
                        className="nexus-tactile inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-[#10B981] px-2 text-[11.5px] font-semibold whitespace-nowrap text-[#050807] hover:bg-emerald-400"
                      >
                        <span>Launch</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </>
                  )}
                </div>
              </>
            )}

            {xrayState.kind === 'limit-pill' && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                      Free-Tier Cap · X-Ray
                    </p>
                    <h3 className="truncate font-display text-[15px] font-semibold text-[#F4F7F5]">
                      {xrayState.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setXrayState(null)}
                    aria-label="Close X-Ray Lens"
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#9BA8A2] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-1.5 text-[12px] leading-snug text-[#D7E2DE]">
                  {xrayState.explanation}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {xrayState.altIds.map((altId) => {
                    const alt = allModels.find((m) => m.id === altId);
                    if (!alt) return null;
                    return (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onAddToolToBuild(alt);
                          setXrayState(null);
                        }}
                        className="nexus-tactile inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/14 px-2.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/24"
                      >
                        <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Use {alt.name}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {xrayState.kind === 'stack-summary' && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                      Workflow · X-Ray
                    </p>
                    <h3 className="font-display text-[14.5px] font-semibold leading-snug text-[#F4F7F5]">
                      {xrayState.loadout.label}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setXrayState(null)}
                    aria-label="Close X-Ray Lens"
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#9BA8A2] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-1.5 text-[11.5px] leading-snug text-[#D7E2DE]">
                  {xrayState.loadout.summary}
                </p>
                <p className="mt-1.5 font-mono text-[10px] text-emerald-300/90">
                  {xrayState.loadout.steps.map((s) => s.model.name).join(' → ')}
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onMakeStackNoSignup();
                      setXrayState(null);
                    }}
                    className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/14 px-2.5 text-[11px] font-semibold whitespace-nowrap text-emerald-100 hover:bg-emerald-500/24"
                  >
                    ⚡ No Sign-Up Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onCopyPrompt(
                        xrayState.loadout.starterPrompt
                          .replace(/\s*\(Stack:[^)]+\)\.?[\s\n]*$/i, '')
                          .trim(),
                        'Starter prompt copied.'
                      );
                      setXrayState(null);
                    }}
                    className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#10B981] px-2.5 text-[11.5px] font-semibold whitespace-nowrap text-[#050807] hover:bg-emerald-400"
                  >
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Prompt</span>
                  </button>
                </div>
              </>
            )}

            {xrayState.kind === 'saved-stack' && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                      Saved Stack · X-Ray
                    </p>
                    <h3 className="font-display text-[14.5px] font-semibold leading-snug text-[#F4F7F5]">
                      {xrayState.saved.label}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setXrayState(null)}
                    aria-label="Close X-Ray Lens"
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#9BA8A2] hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-1.5 font-mono text-[10.5px] text-emerald-300/95">
                  {xrayState.saved.toolIds
                    .map((id) => allModels.find((m) => m.id === id)?.name || id)
                    .join(' → ')}
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onLoadSavedLoadout(xrayState.saved);
                      setXrayState(null);
                    }}
                    className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-2.5 text-[11.5px] font-semibold whitespace-nowrap text-[#050807] hover:bg-emerald-400"
                  >
                    <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>Load Stack</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onCopySavedAgentJson(xrayState.saved);
                      setXrayState(null);
                    }}
                    className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 text-[11px] font-semibold whitespace-nowrap text-[#E5ECE9] hover:border-emerald-400/40"
                  >
                    <Braces className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Agent JSON</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Viewport-Space Touch-Draggable Flying Robot Pod */}
      <div
        ref={containerRef}
        className="pointer-events-none fixed left-0 top-0 z-40 h-[42px] w-[42px] will-change-transform"
        style={{ transform: 'translate3d(260px, 118px, 0)' }}
      >
        <div ref={podTiltRef} className="h-[42px] w-[42px] will-change-transform">
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            aria-label="Helm — drag onto any tool, step, limit pill, or saved stack to X-Ray scan, or tap to open Ask Helm Lens"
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
