import { EDITORIAL_GUIDES, getGuideBySlug } from '../data/guides';
import rawModelsData from '../data/models.json';
import { RadarDataset, RadarModel } from '../types/radar';
import { normalizePathname } from './navigation';

export const SITE_ORIGIN = 'https://freeainexus.com';
export const DEFAULT_VERIFIED_BADGE = 'Verified Dec 31, 2026';

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'article';
}

const dataset = rawModelsData as RadarDataset;

export function getToolSlug(model: RadarModel): string {
  return model.slug || model.id;
}

export function getToolBySlug(
  models: RadarModel[],
  slug: string
): RadarModel | undefined {
  return models.find((m) => getToolSlug(m) === slug || m.id === slug);
}

export function getVerifiedLabel(model: RadarModel): string {
  return model.lastVerified || DEFAULT_VERIFIED_BADGE;
}

export function getAllStaticRoutes(models: RadarModel[] = dataset.models): string[] {
  const staticPages = ['/', '/guides', '/about', '/privacy', '/terms', '/contact'];
  const guidePages = EDITORIAL_GUIDES.map((g) => `/guides/${g.slug}`);
  const toolPages = models.map((m) => `/tool/${getToolSlug(m)}`);
  return [...staticPages, ...guidePages, ...toolPages];
}

export function getRouteMeta(
  pathname: string,
  models: RadarModel[] = dataset.models
): RouteMeta {
  const clean = normalizePathname(pathname);

  if (clean === '/') {
    return {
      title: 'FreeAI Nexus — 100% Free AI Tools, Agents & Open-Source',
      description:
        'Live directory of verified 100% free AI tools, coding agents, and open-source models. Checked every 6 hours—zero paywalls, fake trials, or sign-up traps.',
      canonical: `${SITE_ORIGIN}/`,
      ogType: 'website',
    };
  }

  if (clean === '/guides') {
    return {
      title: 'Free AI Guides & Tutorials — FreeAI Nexus',
      description:
        'Practical, evergreen guides to using truly free AI tools for writing, research, image generation, coding, and local privacy—zero credit card required.',
      canonical: `${SITE_ORIGIN}/guides`,
      ogType: 'website',
    };
  }

  if (clean.startsWith('/guides/')) {
    const slug = clean.slice('/guides/'.length);
    const guide = getGuideBySlug(slug);
    if (guide) {
      return {
        title: `${guide.title} — FreeAI Nexus`,
        description: guide.metaDescription,
        canonical: `${SITE_ORIGIN}/guides/${guide.slug}`,
        ogType: 'article',
      };
    }
  }

  if (clean.startsWith('/tool/')) {
    const slug = clean.slice('/tool/'.length);
    const tool = getToolBySlug(models, slug);
    if (tool) {
      const desc = `${tool.name}: ${tool.purpose} (${tool.freeReality}). Verified $0 access, starter prompt, and honest limits on FreeAI Nexus.`;
      return {
        title: `${tool.name} — Free Tier Review & Starter Prompt | FreeAI Nexus`,
        description: desc.slice(0, 158),
        canonical: `${SITE_ORIGIN}/tool/${getToolSlug(tool)}`,
        ogType: 'article',
      };
    }
  }

  if (clean === '/about') {
    return {
      title: 'About FreeAI Nexus — Zero-Paywall AI Directory & 6-Hour Audits',
      description:
        'Learn how FreeAI Nexus verifies 100% free AI tools every 6 hours, enforces strict zero-paywall standards, and discloses funding transparently.',
      canonical: `${SITE_ORIGIN}/about`,
      ogType: 'website',
    };
  }

  if (clean === '/privacy') {
    return {
      title: 'Privacy Policy — FreeAI Nexus',
      description:
        'FreeAI Nexus Privacy Policy covering Google Analytics 4, Cloudflare Web Analytics, cookies, Google AdSense DART disclosure, GDPR/CCPA rights, and contact info.',
      canonical: `${SITE_ORIGIN}/privacy`,
      ogType: 'website',
    };
  }

  if (clean === '/terms') {
    return {
      title: 'Terms of Service — FreeAI Nexus',
      description:
        'Terms of Service for FreeAI Nexus covering third-party AI tool pricing changes, guide and prompt intellectual property, and warranty disclaimers.',
      canonical: `${SITE_ORIGIN}/terms`,
      ogType: 'website',
    };
  }

  if (clean === '/contact') {
    return {
      title: 'Contact Us — Submit a Free Tool or Report a Paywall | FreeAI Nexus',
      description:
        'Contact FreeAI Nexus at contact@freeainexus.com to submit a genuinely free AI tool, report a paywall or broken link, or send a general inquiry.',
      canonical: `${SITE_ORIGIN}/contact`,
      ogType: 'website',
    };
  }

  return {
    title: 'FreeAI Nexus — 100% Free AI Tools, Agents & Open-Source',
    description:
      'Live directory of verified 100% free AI tools, coding agents, and open-source models. Checked every 6 hours—zero paywalls, fake trials, or sign-up traps.',
    canonical: `${SITE_ORIGIN}/`,
    ogType: 'website',
  };
}

export function applyDocumentMeta(meta: RouteMeta) {
  if (typeof document === 'undefined') return;
  document.title = meta.title;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
    let el = document.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };

  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta('meta[property="og:type"]', 'property', 'og:type', meta.ogType);
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', meta.canonical);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', meta.canonical);
}
