import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { EDITORIAL_GUIDES } from '../src/data/guides';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const modelsPath = path.join(rootDir, 'src/data/models.json');
const publicSitemapPath = path.join(rootDir, 'public/sitemap.xml');
const distDir = path.join(rootDir, 'dist');
const distSitemapPath = path.join(distDir, 'sitemap.xml');

const SITE_ORIGIN = 'https://freeainexus.com';

interface RawModelEntry {
  id: string;
  slug?: string;
}

interface RawCatalog {
  lastChecked?: string;
  models: RawModelEntry[];
}

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSitemap() {
  const catalog = JSON.parse(fs.readFileSync(modelsPath, 'utf8')) as RawCatalog;
  const lastmod = catalog.lastChecked || '2026-12-31';

  const entries: SitemapEntry[] = [
    {
      loc: `${SITE_ORIGIN}/`,
      lastmod,
      changefreq: 'daily',
      priority: '1.0',
    },
    {
      loc: `${SITE_ORIGIN}/guides`,
      lastmod,
      changefreq: 'weekly',
      priority: '0.9',
    },
    ...EDITORIAL_GUIDES.map((guide) => ({
      loc: `${SITE_ORIGIN}/guides/${guide.slug}`,
      lastmod,
      changefreq: 'monthly' as const,
      priority: '0.9',
    })),
    ...catalog.models.map((model) => ({
      loc: `${SITE_ORIGIN}/tool/${model.slug || model.id}`,
      lastmod,
      changefreq: 'weekly' as const,
      priority: '0.8',
    })),
    {
      loc: `${SITE_ORIGIN}/about`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.6',
    },
    {
      loc: `${SITE_ORIGIN}/privacy`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.4',
    },
    {
      loc: `${SITE_ORIGIN}/terms`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.4',
    },
    {
      loc: `${SITE_ORIGIN}/contact`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.6',
    },
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(
          entry.lastmod
        )}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${
          entry.priority
        }</priority>\n  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  fs.writeFileSync(publicSitemapPath, xml, 'utf8');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(distSitemapPath, xml, 'utf8');
  }

  console.log(
    `[sitemap] Generated public/sitemap.xml${
      fs.existsSync(distDir) ? ' and dist/sitemap.xml' : ''
    } with ${entries.length} URLs.`
  );

  // Also emit machine-readable /llms.txt for AI agents and crawlers
  const llmsLines = [
    '# FreeAI Nexus — Verified $0 AI Tools Directory',
    '',
    `> Live directory of ${catalog.models.length} verified 100% free AI tools, coding agents, and open-source models. Last audited ${lastmod}. Zero fake trials, zero credit cards required.`,
    '',
    '## Key Endpoints',
    `- Home & Loadout Builder: ${SITE_ORIGIN}/`,
    `- Guides Hub: ${SITE_ORIGIN}/guides`,
    `- About & Audit Policy: ${SITE_ORIGIN}/about`,
    `- Machine-readable Index: ${SITE_ORIGIN}/llms.txt`,
    '',
    `## Audited $0 Tools (${catalog.models.length})`,
    '',
    ...(
      catalog as unknown as {
        models: Array<{
          id: string;
          slug?: string;
          name?: string;
          url?: string;
          category?: string;
          purpose?: string;
          freeReality?: string;
          noSignup?: boolean;
          runsLocally?: boolean;
        }>;
      }
    ).models.map((m) => {
      const flags = [
        m.noSignup ? 'no-signup' : null,
        m.runsLocally ? 'local' : null,
      ]
        .filter(Boolean)
        .join(', ');
      const meta = [m.category, m.freeReality, flags].filter(Boolean).join(' | ');
      return `- [${m.name || m.id}](${m.url || SITE_ORIGIN}): ${m.purpose || ''} (${meta}) — Review: ${SITE_ORIGIN}/tool/${m.slug || m.id}`;
    }),
    '',
  ];
  const llmsContent = llmsLines.join('\n');
  fs.writeFileSync(path.join(rootDir, 'public/llms.txt'), llmsContent, 'utf8');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsContent, 'utf8');
  }
  console.log(
    `[llms.txt] Generated public/llms.txt${
      fs.existsSync(distDir) ? ' and dist/llms.txt' : ''
    } with ${catalog.models.length} tools.`
  );
}

generateSitemap();
