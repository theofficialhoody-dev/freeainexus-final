import { AnchorHTMLAttributes, MouseEvent } from 'react';

export function normalizePathname(raw: string): string {
  const pathOnly = raw.split('?')[0].split('#')[0] || '/';
  if (pathOnly === '/') return '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}

export function navigateTo(href: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;
  const target = href.startsWith('/') ? href : `/${href}`;
  const current =
    window.location.pathname + window.location.search + window.location.hash;
  if (current === target) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (options?.replace) {
    window.history.replaceState(null, '', target);
  } else {
    window.history.pushState(null, '', target);
  }

  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

interface AppLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function AppLink({ href, onClick, target, ...rest }: AppLinkProps) {
  const isInternal = href.startsWith('/') && !href.startsWith('//');

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      !isInternal ||
      e.defaultPrevented ||
      target === '_blank' ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigateTo(href);
  };

  return <a href={href} target={target} onClick={handleClick} {...rest} />;
}
