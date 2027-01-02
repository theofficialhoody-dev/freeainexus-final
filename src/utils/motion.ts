import { flushSync } from 'react-dom';

type ViewTransitionLike = {
  ready?: Promise<void>;
  finished?: Promise<void>;
};

type ScopedTransitionTarget = {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

/**
 * Safely triggers a subtle micro-haptic pulse on supported touch devices.
 * Never throws on desktop, iOS Safari, or SSR environments.
 */
export function triggerHaptic(durationMs = 8): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore silently on unsupported devices or restricted contexts
  }
}

/**
 * Progressively runs an element-scoped View Transition on `scopeEl` first,
 * falling back to `document.startViewTransition`, while respecting
 * `prefers-reduced-motion: reduce`.
 */
export function runScopedViewTransition(
  scopeEl: HTMLElement | null | undefined,
  update: () => void
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    update();
    return;
  }

  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      update();
      return;
    }
  } catch {
    // Continue gracefully
  }

  const runCommit = () => {
    try {
      flushSync(update);
    } catch {
      update();
    }
  };

  try {
    const scoped = scopeEl as (HTMLElement & ScopedTransitionTarget) | null;
    if (scoped && typeof scoped.startViewTransition === 'function') {
      scoped.startViewTransition(runCommit);
      return;
    }
  } catch {
    // Fall through to document-level View Transition
  }

  try {
    const doc = document as Document & ScopedTransitionTarget;
    if (typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(runCommit);
      return;
    }
  } catch {
    // Fall through to immediate state update
  }

  update();
}
