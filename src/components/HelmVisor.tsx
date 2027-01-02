export type HelmVisorMood = 'idle' | 'scanning' | 'happy';

interface HelmVisorProps {
  mood?: HelmVisorMood;
  size?: number;
  className?: string;
}

/**
 * Expressive cyber-visor SVG for Helm across header, Build cockpit, Rescue scanner,
 * and the interactive Ask Helm sheet.
 * - idle: natural ~4s scaleY blink on dual glowing emerald eyes
 * - scanning: focused squint + emerald scan sweep during the 350ms Magnetic Forge deal
 * - happy: crescent ^ ^ eyes on copy, launch, or save
 */
export function HelmVisor({
  mood = 'idle',
  size = 28,
  className = '',
}: HelmVisorProps) {
  const height = Math.round(size * 0.64);
  const radius = Math.max(5, Math.round(size * 0.28));

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border bg-[#060B09] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_14px_-4px_rgba(16,185,129,0.5)] transition-colors duration-200 ${
        mood === 'scanning'
          ? 'border-emerald-300/75 shadow-[0_0_18px_-3px_rgba(52,211,153,0.8)]'
          : mood === 'happy'
            ? 'border-emerald-300/60 shadow-[0_0_18px_-3px_rgba(16,185,129,0.72)]'
            : 'border-emerald-400/40'
      } ${className}`}
      style={{ width: size, height, borderRadius: radius }}
    >
      {mood === 'scanning' && (
        <span className="helm-visor-scan pointer-events-none absolute inset-y-0 w-3 bg-gradient-to-r from-transparent via-emerald-300/60 to-transparent" />
      )}

      <svg
        width={size}
        height={height}
        viewBox="0 0 36 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="20"
          rx="7"
          stroke="rgba(52,211,153,0.18)"
          strokeWidth="1"
        />

        {mood === 'happy' ? (
          <g className="helm-eye-happy">
            <path
              d="M9.5 13C10.5 9.6 14.5 9.6 15.5 13"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M20.5 13C21.5 9.6 25.5 9.6 26.5 13"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        ) : mood === 'scanning' ? (
          <g>
            <rect
              x="8.6"
              y="9.2"
              width="7"
              height="3.4"
              rx="1.7"
              fill="#6EE7B7"
            />
            <rect
              x="20.4"
              y="9.2"
              width="7"
              height="3.4"
              rx="1.7"
              fill="#6EE7B7"
            />
          </g>
        ) : (
          <g className="helm-eye-blink">
            <rect
              x="10.1"
              y="7.4"
              width="4.6"
              height="7.2"
              rx="2.3"
              fill="#10B981"
            />
            <rect
              x="21.3"
              y="7.4"
              width="4.6"
              height="7.2"
              rx="2.3"
              fill="#10B981"
            />
          </g>
        )}
      </svg>
    </span>
  );
}
