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
    const overviewLower = (model.overview || '').toLowerCase();
    const bestForLower = (model.bestFor || [])
      .map((u) => `${u.title} ${u.tip}`)
      .join(' ')
      .toLowerCase();

    const directNameMatch = nameLower.includes(trimmed);
    if (directNameMatch) {
      score += 50;
    } else if (purposeLower.includes(trimmed) || bestForLower.includes(trimmed)) {
      score += 30;
    }

    for (const token of effectiveTokens) {
      if (nameLower.includes(token)) score += 22;
      if (model.keywords.some((kw) => kw.includes(token) || token.includes(kw)))
        score += 18;
      if (purposeLower.includes(token)) score += 14;
      if (bestForLower.includes(token)) score += 11;
      if (categoryLower.includes(token) || freeLower.includes(token)) score += 8;
      if (overviewLower.includes(token)) score += 6;
    }

    if (score > 0) {
      scored.push({
        model,
        score,
        directNameMatch,
      });
    }
  }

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

export const PROMPT_PRESET_CHIPS: PromptContextChip[] = [
  'Web App',
  'Automation',
  'Creative',
  'Research',
];

const PRESET_REWRITES: Record<PromptContextChip, (model: RadarModel) => string> = {
  'Web App': (model) => {
    if (model.category === 'Image & Video') {
      return `Design clean, modern hero artwork and icons for a simple personal website using ${model.name}.`;
    }
    if (model.category === 'Music & Audio') {
      return `Create a calm, welcoming 15-second background music loop for a personal website using ${model.name}.`;
    }
    if (model.category === 'Chat & Research') {
      return `Help me plan a simple website idea in ${model.name} with a clear checklist of pages, features, and free hosting options.`;
    }
    return `Help me build a clean, easy-to-use personal webpage with ${model.name} that works great on both phone and desktop.`;
  },
  Automation: (model) => {
    if (model.category === 'Image & Video') {
      return `Create a repeatable visual template in ${model.name} so my social posts and thumbnails always look cohesive.`;
    }
    if (model.category === 'Music & Audio') {
      return `Create a crisp intro clip and clean spoken narration in ${model.name} ready to drop into my next video or podcast.`;
    }
    return `Help me turn a repetitive weekly task into a simple step-by-step checklist or helper script using ${model.name}.`;
  },
  Creative: (model) => {
    if (model.category === 'Image & Video') {
      return `Minimalist matte-obsidian product photo on a clean desk, soft natural side light, calm editorial mood.`;
    }
    if (model.category === 'Music & Audio') {
      return `[Verse] Warm relaxed lo-fi beat, mellow piano chords, gentle rhythm, clean and uplifting vibe.`;
    }
    return `Brainstorm 5 fresh, original ideas and short headlines with ${model.name}—keep the tone natural, clear, and human.`;
  },
  Research: (model) => {
    if (model.category === 'Image & Video') {
      return `Create a clean, easy-to-read visual diagram explaining how this topic works for a complete beginner.`;
    }
    if (model.category === 'Music & Audio') {
      return `Clean up background noise from this recording and turn it into a clear, readable transcript.`;
    }
    return `In ${model.name}, explain the pros and cons of the top 3 free options in plain English, with clear links to verify.`;
  },
};

export function isWebReady(model: RadarModel): boolean {
  const setup = model.setupSnippet || '';
  const devRe =
    /npx|pip |npm |yarn |brew |curl |git |docker|python|ollama|code --|lms |\.\/|wget|apt |cargo|install|download|server |serve\b|localhost|:\d{4}|API_KEY|api[_ ]?key|export .*KEY/i;
  return !devRe.test(setup);
}

export function getOutcomeCategoryLabel(model: RadarModel): string {
  switch (model.category) {
    case 'Chat & Research':
      return 'Write & Research';
    case 'Coding & Agents':
      return 'Build & Code';
    case 'Image & Video':
      return 'Images & Video';
    case 'Music & Audio':
      return 'Music & Voice';
    case 'Open Source & Dev':
      return 'Open Source';
    default:
      return model.category;
  }
}

export function getAccessIndicator(model: RadarModel): {
  label: '$0 No Sign-Up' | '$0 Unlimited' | '$0 Free Tier';
  isUnlimited: boolean;
} {
  if (model.noSignup) {
    return { label: '$0 No Sign-Up', isUnlimited: true };
  }
  if (model.status === 'green') {
    return { label: '$0 Unlimited', isUnlimited: true };
  }
  return { label: '$0 Free Tier', isUnlimited: false };
}

export function getFreeTierBadge(model: RadarModel): {
  label: string;
  tone: 'emerald' | 'amber';
} {
  if (model.noSignup) {
    return { label: '$0 No Sign-Up', tone: 'emerald' };
  }
  if (model.status === 'green') {
    return { label: '$0 Unlimited', tone: 'emerald' };
  }
  return { label: '$0 Free Tier', tone: 'amber' };
}

export function getFrictionlessBadge(model: RadarModel): {
  label: '$0 · Local' | '$0 · No Sign-Up' | '$0 Unlimited' | '$0 Free Tier';
  tone: 'emerald' | 'muted';
} {
  if (model.runsLocally) {
    return { label: '$0 · Local', tone: 'emerald' };
  }
  if (model.noSignup) {
    return { label: '$0 · No Sign-Up', tone: 'emerald' };
  }
  if (model.status === 'green') {
    return { label: '$0 Unlimited', tone: 'emerald' };
  }
  return { label: '$0 Free Tier', tone: 'muted' };
}

export function getShortCategoryLabel(model: RadarModel): string {
  switch (model.category) {
    case 'Chat & Research':
      return 'Write & Research';
    case 'Coding & Agents':
      return 'Code';
    case 'Image & Video':
      return 'Images';
    case 'Music & Audio':
      return 'Audio';
    case 'Open Source & Dev':
      return 'Open Source';
    default:
      return model.category;
  }
}

export function getUseCaseTag(model: RadarModel): string {
  return getOutcomeCategoryLabel(model);
}

export function getSetupBadge(model: RadarModel): string {
  return isWebReady(model) ? 'No-Setup Web' : 'Dev / API';
}

export function synthesizeHorizonPrompt(
  model: RadarModel,
  rawQuery: string,
  activePreset: PromptContextChip | null
): string {
  const cleanQuery = rawQuery.replace(/\.\.\.$/, '').trim();
  const basePrompt = activePreset
    ? PRESET_REWRITES[activePreset](model)
    : model.starterPrompt;

  if (!cleanQuery || model.name.toLowerCase().includes(cleanQuery.toLowerCase())) {
    return basePrompt;
  }

  return `Goal: ${cleanQuery}\n\n${basePrompt}`;
}
