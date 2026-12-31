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
}

generateSitemap();
