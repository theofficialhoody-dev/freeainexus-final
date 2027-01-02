import { MouseEvent, useEffect, useRef } from 'react';
import { RadarModel } from '../types/radar';
import { navigateTo } from '../utils/navigation';
import { getToolSlug } from '../utils/seo';

interface AmbientRadarFieldProps {
  models: RadarModel[];
  pulse?: boolean;
  sonarShockwave?: boolean;
  shockwaveNonce?: number;
  highlightedIds?: Set<string>;
  isFiltered?: boolean;
  beaconIds?: Set<string>;
  ambientGlow?: string;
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
  highlightedIds,
  isFiltered = false,
  beaconIds,
  ambientGlow = 'rgba(16,185,129,0.12)',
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

  const hasBeacons = Boolean(beaconIds && beaconIds.size > 0);

  const handleNodeClick = (
    e: MouseEvent<HTMLAnchorElement | SVGAElement>,
    slug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateTo(`/tool/${slug}`);
  };

  return (
    <>
      {/* Full-bleed unclipped ambient radial glow extending cleanly behind the top safe-area */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      >
        <div
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(16, 185, 129, 0.18), transparent 70%)',
          }}
          className={`absolute inset-0 transition-opacity duration-500 ${
            pulse || sonarShockwave ? 'opacity-100' : 'opacity-90'
          }`}
        />
        <div
          style={{
            background: `radial-gradient(ellipse 68% 48% at 50% 34%, ${ambientGlow}, transparent 68%)`,
          }}
          className={`absolute inset-0 transition-transform duration-500 ${
            pulse || sonarShockwave ? 'scale-105 opacity-100' : 'scale-100 opacity-85'
          }`}
        />
      </div>

      {/* Orbital radar SVG strictly below top-[72px] so floating labels never collide behind nav */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[72px] bottom-0 z-0 flex items-center justify-center overflow-x-clip [mask-image:linear-gradient(to_bottom,transparent_0%,black_56px,black_100%)]"
      >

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
          </defs>

          {/* 3 Ultra-faint concentric rings */}
          <circle
            cx="400"
            cy="400"
            r="165"
            stroke={
              pulse || sonarShockwave
                ? 'rgba(16,185,129,0.22)'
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
                ? 'rgba(16,185,129,0.16)'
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
                ? 'rgba(16,185,129,0.12)'
                : 'rgba(255,255,255,0.035)'
            }
            strokeWidth="1"
          />

          {/* Ultra-thin 1px Radar Sonar Ring triggered on Shuffle */}
          {sonarShockwave && (
            <g key={shockwaveNonce} className="radar-shockwave-wave">
              <circle
                cx="400"
                cy="400"
                r="370"
                fill="none"
                stroke="#34D399"
                strokeWidth="1"
                strokeOpacity="0.7"
              />
            </g>
          )}

          {/* Subtle 18s rotating radar sweep wedge */}
          <g className="ambient-radar-sweep origin-[400px_400px]">
            <path
              d="M400 400 L400 30 A370 370 0 0 1 662 138 Z"
              fill="url(#ambientSweepBeam)"
              opacity="0.28"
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

          {/* Interactive Category-Reactive & Clickable Tool Nodes */}
          {models.map((model, idx) => {
            const angleDeg = (idx * 137.5) % 360;
            const angleRad = angleDeg * (Math.PI / 180);
            const ringRadius = 165 + (idx % 3) * 100;
            const cx = Number((400 + Math.cos(angleRad) * ringRadius).toFixed(1));
            const cy = Number((400 + Math.sin(angleRad) * ringRadius).toFixed(1));

            const deltaDeg = (((angleDeg + 45) % 360) + 360) % 360;
            const sector = Math.round(deltaDeg / 15) % 24;
            const sectorClass = `radar-sector-${sector}`;
            const labelOnLeft = cx < 400;
            const slug = getToolSlug(model);

            const isBeacon = Boolean(beaconIds?.has(model.id));
            const isMatched = Boolean(highlightedIds?.has(model.id));
            const litByFilter = isFiltered && isMatched;
            const dimmedByState =
              (hasBeacons && !isBeacon && !litByFilter) ||
              (isFiltered && !isMatched && !isBeacon);

            const dotFill = isBeacon
              ? '#34D399'
              : litByFilter
                ? '#10B981'
                : '#9CA3AF';
            const textFill = isBeacon
              ? '#6EE7B7'
              : litByFilter
                ? '#34D399'
                : '#9CA3AF';
            const nodeOpacity = isBeacon
              ? 0.95
              : litByFilter
                ? 0.8
                : dimmedByState
                  ? 0.15
                  : undefined;

            const useSweepAnimation = !isBeacon && !isFiltered && !hasBeacons;

            return (
              <a
                key={model.id}
                href={`/tool/${slug}`}
                onClick={(e) => handleNodeClick(e, slug)}
                tabIndex={-1}
                className="pointer-events-auto cursor-pointer group/node"
              >
                {isBeacon && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="6"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="1"
                    className="radar-beacon-ring"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isBeacon ? '3.4' : litByFilter ? '2.8' : '2.4'}
                  fill={dotFill}
                  opacity={nodeOpacity}
                  className={`radar-node-transition group-hover/node:fill-white ${
                    useSweepAnimation ? `radar-blip-dot ${sectorClass}` : ''
                  }`}
                />
                <text
                  x={labelOnLeft ? cx - 7 : cx + 7}
                  y={cy + 3}
                  textAnchor={labelOnLeft ? 'end' : 'start'}
                  fill={textFill}
                  opacity={nodeOpacity}
                  className={`radar-node-transition font-mono text-[10px] font-medium tracking-wider uppercase group-hover/node:fill-white group-hover/node:opacity-100 ${
                    useSweepAnimation ? `radar-blip-label ${sectorClass}` : ''
                  }`}
                >
                  {getRadarCallsign(model)}
                </text>
              </a>
            );
          })}
        </svg>
      </div>
    </div>
    </>
  );
}
