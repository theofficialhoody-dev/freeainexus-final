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
      return `[${model.name}] Design minimalist matte-obsidian product artwork and UI visual assets for a modern Web App. High contrast, zero text clutter.`;
    }
    if (model.category === 'Music & Audio') {
      return `[${model.name}] Produce a subtle 15-second ambient background loop and crisp UI confirmation stems for a modern Web App.`;
    }
    if (model.category === 'Chat & Research') {
      return `Use ${model.name} to architect a $0/mo Web App stack with free-tier APIs, database boundaries, and static edge deployment steps.`;
    }
    return `Using ${model.name}, scaffold a responsive TypeScript Web App with clean dark-mode Tailwind UI, accessible controls, and zero paid external APIs.`;
  },
  Automation: (model) => {
    if (model.category === 'Image & Video') {
      return `[${model.name}] Create a consistent batch visual style template for an automated social and content publishing pipeline.`;
    }
    if (model.category === 'Music & Audio') {
      return `[${model.name}] Generate normalized intro/outro audio stingers and spoken narration ready for automated podcast or video assembly.`;
    }
    return `Using ${model.name}, write an idempotent Automation script (CLI / Node.js or Python) with structured logging, dry-run mode, and retry backoff.`;
  },
  Creative: (model) => {
    if (model.category === 'Image & Video') {
      return `[${model.name}] Minimalist industrial hardware shot on obsidian slate, soft emerald rim lighting, 35mm lens, clean composition.`;
    }
    if (model.category === 'Music & Audio') {
      return `[${model.name}] [Verse] Warm analog synthwave groove, 106 BPM, mellow sub-bass, crisp snare, clean studio hook.`;
    }
    return `Use ${model.name} to explore 5 bold Creative product concepts, interactive micro-flows, and crisp copywriting angles with zero fluff.`;
  },
  Research: (model) => {
    if (model.category === 'Image & Video') {
      return `[${model.name}] Generate clean isometric system architecture diagrams and editorial visuals illustrating a technical Research brief.`;
    }
    if (model.category === 'Music & Audio') {
      return `[${model.name}] Clean background noise and transcribe interview audio locally for Research analysis with speaker separation.`;
    }
    return `In ${model.name}, compare the top 3 open-source options in 2026 across benchmarks, privacy, and real free-tier limits with primary citations.`;
  },
};

export function isWebReady(model: RadarModel): boolean {
  const setup = model.setupSnippet || '';
  const devRe =
    /npx|pip |npm |yarn |brew |curl |git |docker|python|ollama|code --|lms |\.\/|wget|apt |cargo|install|download|server |serve\b|localhost|:\d{4}|API_KEY|api[_ ]?key|export .*KEY/i;
  return !devRe.test(setup);
}

export function getUseCaseTag(model: RadarModel): string {
  switch (model.category) {
    case 'Coding & Agents':
      return 'Coding & Agents';
    case 'Open Source & Dev':
      return 'Coding & Agents';
    case 'Chat & Research':
      return 'Chat & Writing';
    case 'Image & Video':
      return 'Image & Video';
    case 'Music & Audio':
      return 'Audio';
    default:
      return model.category;
  }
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
