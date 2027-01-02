import { RefObject, useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 40, className = '' }: BrandMarkProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const maskId = `freeainexus-mask-${safeId}`;
  const sweepId = `freeainexus-sweep-${safeId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect width="48" height="48" fill="white" />
          <path
            d="M12.8 22.3C12.8 16.22 17.81 11.3 24 11.3C30.19 11.3 35.2 16.22 35.2 22.3V28.3C35.2 30.4 33.2 31.3 30.6 31.3C27.7 31.3 25.9 32.3 24.85 33.7C24.42 34.25 23.58 34.25 23.15 33.7C22.1 32.3 20.3 31.3 17.4 31.3C14.8 31.3 12.8 30.4 12.8 28.3V22.3Z"
            fill="black"
            stroke="black"
            strokeWidth="3.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <rect
            x="10.8"
            y="19.6"
            width="2.2"
            height="5.5"
            rx="1.1"
            fill="black"
            stroke="black"
            strokeWidth="3.4"
          />
          <rect
            x="35.0"
            y="19.6"
            width="2.2"
            height="5.5"
            rx="1.1"
            fill="black"
            stroke="black"
            strokeWidth="3.4"
          />
        </mask>
        <linearGradient
          id={sweepId}
          gradientUnits="userSpaceOnUse"
          x1="24"
          y1="24"
          x2="9.15"
          y2="9.15"
        >
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.88" />
          <stop offset="47%" stopColor="#10B981" stopOpacity="0.88" />
          <stop offset="70%" stopColor="#10B981" stopOpacity="0.66" />
          <stop offset="92%" stopColor="#10B981" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.32" />
        </linearGradient>
      </defs>
      <g mask={`url(#${maskId})`}>
        <circle
          cx="24"
          cy="24"
          r="21.0"
          stroke="#10B981"
          strokeWidth="2.1"
          strokeOpacity="0.22"
          strokeDasharray="123.5 8.5"
          strokeLinecap="round"
          transform="rotate(-129 24 24)"
        />
        <circle
          cx="24"
          cy="24"
          r="17.3"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeOpacity="0.45"
          strokeDasharray="100.6 8.1"
          strokeLinecap="round"
          transform="rotate(-127 24 24)"
        />
        <circle
          cx="24"
          cy="24"
          r="13.6"
          stroke="#10B981"
          strokeWidth="2.3"
          strokeOpacity="0.72"
          strokeDasharray="77.6 7.8"
          strokeLinecap="round"
          transform="rotate(-124.5 24 24)"
        />
        <circle
          cx="24"
          cy="24"
          r="9.9"
          stroke="#10B981"
          strokeWidth="2.4"
          strokeOpacity="0.95"
          strokeDasharray="54.8 7.4"
          strokeLinecap="round"
          transform="rotate(-120 24 24)"
        />
        <line
          x1="24"
          y1="24"
          x2="9.15"
          y2="9.15"
          stroke={`url(#${sweepId})`}
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M12.8 22.3C12.8 16.22 17.81 11.3 24 11.3C30.19 11.3 35.2 16.22 35.2 22.3V28.3C35.2 30.4 33.2 31.3 30.6 31.3C27.7 31.3 25.9 32.3 24.85 33.7C24.42 34.25 23.58 34.25 23.15 33.7C22.1 32.3 20.3 31.3 17.4 31.3C14.8 31.3 12.8 30.4 12.8 28.3V22.3Z"
        fill="#FFFFFF"
      />
      <rect x="10.8" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="35.0" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="15.2" y="19.7" width="17.6" height="8.6" rx="4.3" fill="#0B0D11" />
      <circle cx="24" cy="24" r="3.15" fill="#10B981" />
    </svg>
  );
}

interface GhostMascotProps {
  size?: number;
  hopping?: boolean;
  celebrating?: boolean;
  idle?: boolean;
  lookX?: number;
  lookY?: number;
  visorRef?: RefObject<SVGGElement | null>;
  className?: string;
}

export function GhostMascot({
  size = 48,
  hopping = false,
  celebrating = false,
  idle = false,
  lookX = 0,
  lookY = 0,
  visorRef,
  className = '',
}: GhostMascotProps) {
  const stateClass = celebrating
    ? 'ghost-celebrate-active'
    : hopping
      ? 'ghost-hop-active'
      : idle
        ? 'ghost-breathe'
        : '';

  const visorColor = celebrating ? '#34D399' : '#10B981';

  return (
    <svg
      width={size}
      height={size}
      viewBox="10 10 28 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 overflow-visible transition-transform duration-200 group-hover:scale-105 ${stateClass} ${className}`}
    >
      <path
        d="M12.8 22.3C12.8 16.22 17.81 11.3 24 11.3C30.19 11.3 35.2 16.22 35.2 22.3V28.3C35.2 30.4 33.2 31.3 30.6 31.3C27.7 31.3 25.9 32.3 24.85 33.7C24.42 34.25 23.58 34.25 23.15 33.7C22.1 32.3 20.3 31.3 17.4 31.3C14.8 31.3 12.8 30.4 12.8 28.3V22.3Z"
        fill="#FFFFFF"
      />
      <rect x="10.8" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="35.0" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="15.2" y="19.7" width="17.6" height="8.6" rx="4.3" fill="#0B0D11" />
      <g
        ref={visorRef}
        style={{
          transform: `translate(${lookX}px, ${lookY}px)`,
          transition: visorRef ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <circle
          cx="24"
          cy="24"
          r={celebrating ? 3.45 : 3.15}
          fill={visorColor}
          className={`ghost-visor ${idle && !celebrating && !hopping ? 'ghost-idle-blink' : ''}`}
        />
      </g>
    </svg>
  );
}

interface BrandLockupProps {
  iconSize?: number;
}

export function BrandLockup({ iconSize = 40 }: BrandLockupProps) {
  return (
    <span
      className="inline-flex items-center gap-[5px] whitespace-nowrap shrink-0"
      aria-label="freeainexus"
    >
      <BrandMark size={iconSize} />
      <span className="inline-flex items-baseline font-display text-[24px] sm:text-[27px] leading-none tracking-[-0.045em] lowercase -translate-y-[1px]">
        <span className="font-bold text-white">freeai</span>
        <span className="font-medium text-[#9CA3AF]">nexus</span>
      </span>
    </span>
  );
}
