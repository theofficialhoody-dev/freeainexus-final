import { useEffect, useRef } from 'react';
import { RadarModel } from '../types/radar';

interface AmbientRadarFieldProps {
  models: RadarModel[];
  pulse?: boolean;
  sonarShockwave?: boolean;
  shockwaveNonce?: number;
}

const CALLSIGN_MAP: Record<string, string> = {
  'google-ai-studio': 'AI STUDIO',
  'cline-openrouter-free': 'CLINE',
  'github-copilot-free': 'COPILOT',
  'rea-reverse-engineer': 'REA MCP',
  'open-webui': 'OPEN WEBUI',
  'fabric-miessler': 'FABRIC',
  'duck-ai': 'DUCK.AI',
  'deepseek-chat': 'DEEPSEEK',
  'perplexity-free': 'PERPLEXITY',
  'google-whisk-imagefx': 'WHISK',
  'microsoft-designer': 'DESIGNER',
  'ideogram-free': 'IDEOGRAM',
  'kling-ai-free': 'KLING AI',
  'hailuo-ai-free': 'HAILUO',
  'audacity-openvino': 'AUDACITY',
  'suno-free': 'SUNO',
  'udio-free': 'UDIO',
  'elevenlabs-free': 'ELEVENLABS',
};

function getRadarCallsign(model: RadarModel): string {
  return CALLSIGN_MAP[model.id] || model.name.toUpperCase();
}

export function AmbientRadarField({
  models,
  pulse = false,
  sonarShockwave = false,
  shockwaveNonce = 0,
}: AmbientRadarFieldProps) {
  const parallaxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = parallaxRef.current;
    if (!el || typeof window === 'undefined') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      el.style.transform = '';
      return;
    }

    let rafId = 0;
    const applyParallax = () => {
      rafId = 0;
      const offset = Math.min(120, window.scrollY * 0.08);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (motionQuery.matches || rafId !== 0) return;
      rafId = window.requestAnimationFrame(applyParallax);
    };

    applyParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-[76px] bottom-0 z-0 flex items-center justify-center overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_64px,black_100%)]"
    >
      {/* Subtle radial emerald aura */}
      <div
        className={`absolute h-[680px] w-[860px] rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.12),transparent_62%)] transition-all duration-500 sm:h-[820px] sm:w-[1060px] ${
          pulse || sonarShockwave
            ? 'scale-105 opacity-100'
            : 'scale-100 opacity-85'
        }`}
      />

      {/* Viewport-Centered Symmetrical Radar with Gentle Scroll Parallax */}
      <div
        ref={parallaxRef}
        className="relative h-[780px] w-[780px] will-change-transform sm:h-[960px] sm:w-[960px]"
      >
        <svg
          viewBox="0 0 800 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient
              id="ambientSweepBeam"
              x1="400"
              y1="400"
              x2="662"
              y2="138"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.2" />
            </linearGradient>
            <radialGradient id="shockwaveGlow" cx="50%" cy="50%" r="50%">
              <stop offset="72%" stopColor="#10B981" stopOpacity="0" />
              <stop offset="94%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 3 Ultra-faint concentric rings */}
          <circle
            cx="400"
            cy="400"
            r="165"
            stroke={
              pulse || sonarShockwave
                ? 'rgba(16,185,129,0.2)'
                : 'rgba(255,255,255,0.045)'
            }
            strokeWidth="1"
          />
          <circle
            cx="400"
            cy="400"
            r="265"
            stroke={
              pulse || sonarShockwave
                ? 'rgba(16,185,129,0.15)'
                : 'rgba(255,255,255,0.04)'
            }
            strokeWidth="1"
          />
          <circle
            cx="400"
            cy="400"
            r="370"
            stroke={
              pulse || sonarShockwave
                ? 'rgba(16,185,129,0.11)'
                : 'rgba(255,255,255,0.035)'
            }
            strokeWidth="1"
          />

          {/* Radial Shockwave Ring triggered from Ghost Mascot */}
          {sonarShockwave && (
            <g key={shockwaveNonce} className="radar-shockwave-wave">
              <circle
                cx="400"
                cy="400"
                r="370"
                fill="url(#shockwaveGlow)"
                stroke="#10B981"
                strokeWidth="1.5"
                strokeOpacity="0.65"
              />
            </g>
          )}

          {/* Subtle 18s rotating radar sweep wedge (trailing behind leading edge at -45deg) */}
          <g className="ambient-radar-sweep origin-[400px_400px]">
            <path
              d="M400 400 L400 30 A370 370 0 0 1 662 138 Z"
              fill="url(#ambientSweepBeam)"
              opacity="0.32"
            />
            <line
              x1="400"
              y1="400"
              x2="662"
              y2="138"
              stroke="rgba(16,185,129,0.22)"
              strokeWidth="1"
            />
          </g>

          {/* Sweep-Activated Tool Blips + Whisper-Quiet Monospace AI Labels */}
          {models.map((model, idx) => {
            const angleDeg = (idx * 137.5) % 360;
            const angleRad = angleDeg * (Math.PI / 180);
            const ringRadius = 165 + (idx % 3) * 100;
            const cx = Number((400 + Math.cos(angleRad) * ringRadius).toFixed(1));
            const cy = Number((400 + Math.sin(angleRad) * ringRadius).toFixed(1));

            // Leading beam edge starts at -45deg and rotates clockwise over 18s
            const deltaDeg = (((angleDeg + 45) % 360) + 360) % 360;
            const sector = Math.round(deltaDeg / 15) % 24;
            const sectorClass = `radar-sector-${sector}`;
            const labelOnLeft = cx < 400;

            return (
              <g key={model.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="2.4"
                  fill="#9CA3AF"
                  opacity="0.15"
                  className={`radar-blip-dot ${sectorClass}`}
                />
                <text
                  x={labelOnLeft ? cx - 7 : cx + 7}
                  y={cy + 3}
                  textAnchor={labelOnLeft ? 'end' : 'start'}
                  fill="#9CA3AF"
                  opacity="0.15"
                  className={`font-mono text-[10px] font-medium tracking-wider uppercase radar-blip-label ${sectorClass}`}
                >
                  {getRadarCallsign(model)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
