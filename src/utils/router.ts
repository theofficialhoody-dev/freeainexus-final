import { RadarModel } from '../types/radar';

export interface RankedModel {
  model: RadarModel;
  score: number;
  directNameMatch: boolean;
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'for',
  'of',
  'in',
  'on',
  'with',
  'and',
  'or',
  'make',
  'create',
  'want',
  'need',
  'how',
  'can',
  'i',
  'my',
  'free',
  'best',
  'ai',
  'tool',
  'tools',
  'build',
  'generate',
  'zero',
  'no',
  'card',
  'credit',
  'limits',
  'limit',
  'subscription',
  'page',
]);

export function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export function routeModels(models: RadarModel[], query: string): RankedModel[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    // Always prioritize truly 100% free (green) tools above capped free tiers (yellow)
    return [...models]
      .sort((a, b) => {
        if (a.status === b.status) return 0;
        return a.status === 'green' ? -1 : 1;
      })
      .map((model) => ({
        model,
        score: model.status === 'green' ? 1 : 0,
        directNameMatch: false,
      }));
  }

  const tokens = tokenizeQuery(trimmed);
  const effectiveTokens = tokens.length > 0 ? tokens : trimmed.split(/\s+/).filter(Boolean);

  const scored: RankedModel[] = [];

  for (const model of models) {
    let score = 0;
    const nameLower = model.name.toLowerCase();
    const categoryLower = model.category.toLowerCase();
    const purposeLower = model.purpose.toLowerCase();
    const freeLower = model.freeReality.toLowerCase();

    const directNameMatch = nameLower.includes(trimmed);
    if (directNameMatch) {
      score += 50;
    }

    for (const token of effectiveTokens) {
      if (nameLower.includes(token)) score += 22;
      if (model.keywords.some((kw) => kw.includes(token) || token.includes(kw))) score += 18;
      if (purposeLower.includes(token)) score += 12;
      if (categoryLower.includes(token) || freeLower.includes(token)) score += 8;
    }

    if (score > 0) {
      scored.push({ model, score, directNameMatch });
    }
  }

  // Sort: direct tool name searches rank first; otherwise 100% free (green) always ranks above capped free tiers (yellow), then by relevance score
  return scored.sort((a, b) => {
    if (a.directNameMatch !== b.directNameMatch) {
      return a.directNameMatch ? -1 : 1;
    }
    if (a.model.status !== b.model.status) {
      return a.model.status === 'green' ? -1 : 1;
    }
    return b.score - a.score;
  });
}

export function buildModelStatusSummary(
  model: RadarModel,
  brandName: string,
  tagline?: string
): string {
  const indicator = model.status === 'green' ? '🟢' : '🟡';
  const header = tagline ? `${brandName} — ${tagline}` : brandName;
  return `${header}\nVerified Pick: ${model.name} (${indicator} ${model.statusText})\n${model.purpose}\nReality: ${model.freeReality}\nTry free: ${model.affiliateUrl || model.url}`;
}

export function buildRadarSummary(
  brandName: string,
  tagline: string,
  lastChecked: string,
  models: RadarModel[],
  activeCategory: string
): string {
  const trulyFreeCount = models.filter((m) => m.status === 'green').length;
  const cappedCount = models.filter((m) => m.status === 'yellow').length;
  const lines = models
    .filter((m) => (activeCategory === 'All (Trending)' ? true : m.category === activeCategory))
    .sort((a, b) => (a.status === b.status ? 0 : a.status === 'green' ? -1 : 1))
    .slice(0, 5)
    .map(
      (m) =>
        `${m.status === 'green' ? '🟢' : '🟡'} ${m.name} — ${m.freeReality} (${m.affiliateUrl || m.url})`
    );

  return [
    `${brandName} · ${tagline}`,
    `Checked ${lastChecked} · ${trulyFreeCount} 100% Free · ${cappedCount} Capped Free Tiers`,
    '',
    ...lines,
  ].join('\n');
}

const GENERIC_GOALS = new Set([
  'write code',
  'open source tools',
  'generate images',
  'make music',
]);

export function buildTailoredPrompt(model: RadarModel, rawQuery: string): string {
  const cleanQuery = rawQuery.replace(/\.\.\.$/, '').trim();
  if (!cleanQuery) return model.starterPrompt;

  const lower = cleanQuery.toLowerCase();
  if (GENERIC_GOALS.has(lower) || model.name.toLowerCase().includes(lower)) {
    return model.starterPrompt;
  }

  return `Goal: ${cleanQuery}\n\n${model.starterPrompt}`;
}

