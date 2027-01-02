export type HelmCoreMood = 'idle' | 'scanning' | 'happy';

interface HelmCoreProps {
  mood?: HelmCoreMood;
  size?: number;
  className?: string;
}

/**
 * Single expressive cyber-visor companion for FreeAI Nexus.
 * - idle: natural 4s scaleY blink on dual glowing emerald eyes
 * - scanning: focused visor with emerald scan sweep during Magnetic Forge deals
 * - happy: crescent ^ ^ eyes on copy, launch, or save
 */
export function HelmCore({
  mood = 'idle',
  size = 36,
  className = '',
}: HelmCoreProps) {
  const height = Math.round(size * 0.62);

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[9px] border border-emerald-400/35 bg-[#070C0A] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_14px_-4px_rgba(16,185,129,0.45)] ${
        mood === 'scanning' ? 'border-emerald-300/65 shadow-[0_0_18px_-3px_rgba(52,211,153,0.75)]' : ''
      } ${className}`}
      style={{ width: size, height }}
    >
      {/* Subtle horizontal scanline sweep when Magnetic Forge deals */}
      {mood === 'scanning' && (
        <span className="helm-visor-scan pointer-events-none absolute inset-y-0 w-3 bg-gradient-to-r from-transparent via-emerald-300/55 to-transparent" />
      )}

      <svg
        width={size}
        height={height}
        viewBox="0 0 36 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10"
      >
        {/* Subtle inner glass bezel */}
        <rect
          x="1"
          y="1"
          width="34"
          height="20"
          rx="7"
          stroke="rgba(52,211,153,0.16)"
          strokeWidth="1"
        />

        {mood === 'happy' ? (
          <g className="helm-eye-happy">
            <path
              d="M9.5 13C10.5 9.8 14.5 9.8 15.5 13"
              stroke="#34D399"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M20.5 13C21.5 9.8 25.5 9.8 26.5 13"
              stroke="#34D399"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        ) : mood === 'scanning' ? (
          <g>
            <rect
              x="9"
              y="9.2"
              width="6.5"
              height="3.6"
              rx="1.8"
              fill="#6EE7B7"
            />
            <rect
              x="20.5"
              y="9.2"
              width="6.5"
              height="3.6"
              rx="1.8"
              fill="#6EE7B7"
            />
          </g>
        ) : (
          <g className="helm-eye-blink">
            <rect
              x="10.2"
              y="7.6"
              width="4.4"
              height="6.8"
              rx="2.2"
              fill="#10B981"
            />
            <rect
              x="21.4"
              y="7.6"
              width="4.4"
              height="6.8"
              rx="2.2"
              fill="#10B981"
            />
          </g>
        )}
      </svg>
    </span>
  );
}
