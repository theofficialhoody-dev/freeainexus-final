import { PromptContextChip, RadarModel } from '../types/radar';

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
  'ship',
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
  const effectiveTokens =
    tokens.length > 0 ? tokens : trimmed.split(/\s+/).filter(Boolean);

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
      if (model.keywords.some((kw) => kw.includes(token) || token.includes(kw)))
        score += 18;
      if (purposeLower.includes(token)) score += 12;
      if (categoryLower.includes(token) || freeLower.includes(token)) score += 8;
    }

    if (score > 0) {
      scored.push({ model, score, directNameMatch });
    }
  }

  // Direct tool name searches rank first; otherwise 100% free (green) always ranks above capped free tiers (yellow), then by relevance score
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
    .filter((m) =>
      activeCategory === 'All' ? true : m.category === activeCategory
    )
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

const CONTEXT_REWRITES: Record<PromptContextChip, (model: RadarModel) => string> = {
  'Web App': (model) => {
    if (model.category === 'Image & Video') {
      return `Design crisp dark-mode hero artwork and UI icon assets for a modern Web App (${model.name}). High contrast, clean negative space, zero text clutter.`;
    }
    if (model.category === 'Music & Audio') {
      return `Produce a clean 15-second subtle ambient background loop and crisp UI interaction stems for a modern Web App (${model.name}).`;
    }
    if (model.category === 'Chat & Research') {
      return `Architect a zero-subscription Web App stack using verified 2026 free-tier APIs and edge hosting. Include schema, auth boundaries, and deployment checklist.`;
    }
    return `Scaffold a responsive React + TypeScript Web App with modular state hooks, accessible keyboard navigation, and zero paid external dependencies.`;
  },
  Automation: (model) => {
    if (model.category === 'Image & Video') {
      return `Create a consistent batch-friendly visual style template for an automated social & content publishing pipeline (${model.name}).`;
    }
    if (model.category === 'Music & Audio') {
      return `Generate modular intro/outro audio stingers and normalized voiceover narration ready for automated podcast or video batch assembly.`;
    }
    return `Write a reliable, idempotent Automation script (CLI / Node.js or Python) with structured logging, dry-run mode, retry backoff, and zero paid SaaS dependencies.`;
  },
  Creative: (model) => {
    if (model.category === 'Image & Video') {
      return `Generate a high-craft Creative visual concept on matte obsidian slate with directional studio rim lighting, clean geometry, and filmic depth.`;
    }
    if (model.category === 'Music & Audio') {
      return `Compose an expressive, original Creative track with warm analog textures, crisp percussion transients, and clean stereo separation.`;
    }
    return `Brainstorm 5 bold Creative product directions, interactive micro-experiences, and visual storytelling hooks tailored for maximum clarity and delight.`;
  },
  Research: (model) => {
    if (model.category === 'Image & Video') {
      return `Generate clean visual comparison diagrams and clear editorial illustrations explaining complex technical concepts for a Research brief.`;
    }
    if (model.category === 'Music & Audio') {
      return `Clean and transcribe recorded interview audio locally for qualitative Research synthesis with timestamped speaker markers.`;
    }
    return `Conduct deep primary-source Research comparing 2026 open-source approaches, trade-offs, benchmarks, and real free-tier constraints with citations.`;
  },
};

export function synthesizePrompt(
  model: RadarModel,
  rawQuery: string,
  contextChip: PromptContextChip | null
): string {
  const cleanQuery = rawQuery.replace(/\.\.\.$/, '').trim();
  const basePrompt = contextChip
    ? CONTEXT_REWRITES[contextChip](model)
    : model.starterPrompt;

  if (!cleanQuery || model.name.toLowerCase().includes(cleanQuery.toLowerCase())) {
    return basePrompt;
  }

  return `Goal: ${cleanQuery}\n\n${basePrompt}`;
}
