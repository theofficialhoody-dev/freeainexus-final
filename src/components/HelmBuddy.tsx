import { useId } from 'react';
import { triggerHaptic } from '../utils/motion';

export type HelmMood = 'idle' | 'shuffling' | 'celebrate';

interface HelmBuddyProps {
  mood?: HelmMood;
  size?: number;
  ring?: boolean;
  onClick?: () => void;
  label?: string;
  className?: string;
}

export function HelmBuddy({
  mood = 'idle',
  size = 22,
  ring = false,
  onClick,
  label = 'Helm co-pilot',
  className = '',
}: HelmBuddyProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const maskId = `helm-mask-${safeId}`;
  const sweepId = `helm-sweep-${safeId}`;

  const moodClass =
    mood === 'shuffling'
      ? 'helm-mood-shuffling'
      : mood === 'celebrate'
        ? 'helm-mood-celebrate'
        : 'helm-mood-idle';

  const visorColor = mood === 'celebrate' ? '#34D399' : '#10B981';

  const svg = ring ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${moodClass} ${className}`}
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
      <circle
        cx="24"
        cy="24"
        r={mood === 'celebrate' ? 3.45 : 3.15}
        fill={visorColor}
      />
    </svg>
  ) : (
    <svg
      width={size}
      height={size}
      viewBox="10 10 28 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${moodClass} ${className}`}
    >
      <path
        d="M12.8 22.3C12.8 16.22 17.81 11.3 24 11.3C30.19 11.3 35.2 16.22 35.2 22.3V28.3C35.2 30.4 33.2 31.3 30.6 31.3C27.7 31.3 25.9 32.3 24.85 33.7C24.42 34.25 23.58 34.25 23.15 33.7C22.1 32.3 20.3 31.3 17.4 31.3C14.8 31.3 12.8 30.4 12.8 28.3V22.3Z"
        fill="#FFFFFF"
      />
      <rect x="10.8" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="35.0" y="19.6" width="2.2" height="5.5" rx="1.1" fill="#FFFFFF" />
      <rect x="15.2" y="19.7" width="17.6" height="8.6" rx="4.3" fill="#0B0D11" />
      <circle
        cx="24"
        cy="24"
        r={mood === 'celebrate' ? 3.45 : 3.15}
        fill={visorColor}
      />
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={() => {
          triggerHaptic();
          onClick();
        }}
        aria-label={label}
        title={label}
        className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
      >
        {svg}
      </button>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
      {svg}
    </span>
  );
}
