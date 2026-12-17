import { RadarModel, ToolCategory } from '../types/radar';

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

export interface MadLibPreset {
  label: string;
  buildPrompt: (model: RadarModel) => string;
}

const CATEGORY_PRESETS: Record<ToolCategory, MadLibPreset[]> = {
  'Coding & Agents': [
    {
      label: 'SaaS Web App',
      buildPrompt: (m) =>
        `Using ${m.name}, scaffold a responsive TypeScript SaaS Web App with clean dark-mode Tailwind UI, accessible forms, and zero paid external APIs.`,
    },
    {
      label: 'Chrome Extension',
      buildPrompt: (m) =>
        `Using ${m.name}, build a Manifest V3 Chrome Extension with a crisp popup UI, local storage state, and zero external tracking.`,
    },
    {
      label: 'Python Bot',
      buildPrompt: (m) =>
        `Using ${m.name}, write a modular Python automation bot with typed config, retry backoff, dry-run logging, and zero paid SaaS dependencies.`,
    },
    {
      label: 'API Backend',
      buildPrompt: (m) =>
        `Using ${m.name}, design a clean REST API backend with Zod input validation, rate limiting, and structured JSON error handling.`,
    },
  ],
  'Open Source & Dev': [
    {
      label: 'Local RAG Chat',
      buildPrompt: (m) =>
        `Configure ${m.name} to index a local folder of Markdown and PDF docs for private offline question answering with source citations.`,
    },
    {
      label: 'CLI Automation',
      buildPrompt: (m) =>
        `Use ${m.name} to automate repetitive terminal diagnostics, git diff reviews, and structured changelog generation 100% locally.`,
    },
    {
      label: 'Code Audit',
      buildPrompt: (m) =>
        `Run ${m.name} across this repository to flag security issues, dead dependencies, and race conditions with file-and-line evidence.`,
    },
    {
      label: 'Self-Hosted API',
      buildPrompt: (m) =>
        `Expose ${m.name} as a private OpenAI-compatible localhost endpoint so local IDE agents run with zero cloud cost.`,
    },
  ],
  'Chat & Research': [
    {
      label: 'PDF Study Brief',
      buildPrompt: (m) =>
        `In ${m.name}, synthesize these technical PDFs into a crisp 1-page study guide highlighting key claims, caveats, and exact page citations.`,
    },
    {
      label: 'Compare Tools',
      buildPrompt: (m) =>
        `Ask ${m.name} to compare the top 3 open-source alternatives in 2026 across speed, privacy, hardware needs, and real free limits.`,
    },
    {
      label: 'Literature Review',
      buildPrompt: (m) =>
        `Use ${m.name} to map primary papers, benchmark tables, and conflicting findings on [Topic] with direct source URLs.`,
    },
    {
      label: 'Executive Memo',
      buildPrompt: (m) =>
        `Draft a concise, jargon-free 5-bullet decision memo in ${m.name} covering architecture risks, cost ($0), and next steps.`,
    },
  ],
  'Image & Video': [
    {
      label: 'Product Shot',
      buildPrompt: (m) =>
        `[${m.name}] Minimalist matte-obsidian hardware product shot on slate stone, soft emerald rim lighting, 35mm lens, shallow depth of field.`,
    },
    {
      label: 'App Icon & UI',
      buildPrompt: (m) =>
        `[${m.name}] Precision geometric app icon mark on dark charcoal glass, crisp high-contrast silhouette, zero text clutter.`,
    },
    {
      label: 'YouTube Thumbnail',
      buildPrompt: (m) =>
        `[${m.name}] High-contrast dark-mode creator thumbnail with bold focal subject, clean negative space on left, dramatic studio rim light.`,
    },
    {
      label: 'Cinematic B-Roll',
      buildPrompt: (m) =>
        `[${m.name}] Slow 24fps dolly-in camera movement through atmospheric misty neon street at dusk, steady horizon, natural film grain.`,
    },
  ],
  'Music & Audio': [
    {
      label: 'Lo-Fi Beat',
      buildPrompt: (m) =>
        `[${m.name}] Warm analog lo-fi hip-hop beat, 88 BPM, dusty Rhodes chords, mellow sub-bass, crisp snare, instrumental focus loop.`,
    },
    {
      label: 'Synthwave Hook',
      buildPrompt: (m) =>
        `[${m.name}] [Chorus] Driving 108 BPM midnight synthwave track, punchy analog bassline, bright arpeggio, emotive clean vocals.`,
    },
    {
      label: 'Podcast Clean',
      buildPrompt: (m) =>
        `[${m.name}] Isolate spoken dialogue cleanly from room echo and background hum locally, then export normalized 48kHz WAV stems.`,
    },
    {
      label: 'Product Voiceover',
      buildPrompt: (m) =>
        `[${m.name}] Calm, confident 20-second product launch narration: "Stop paying for bloated subscriptions—build faster with verified free tools."`,
    },
  ],
};

export function getCategoryPresets(category: ToolCategory): MadLibPreset[] {
  return CATEGORY_PRESETS[category];
}

export function synthesizeMadLibPrompt(
  model: RadarModel,
  rawQuery: string,
  activePresetLabel: string | null
): string {
  const cleanQuery = rawQuery.replace(/\.\.\.$/, '').trim();
  const presets = CATEGORY_PRESETS[model.category];
  const matchedPreset = activePresetLabel
    ? presets.find((p) => p.label === activePresetLabel)
    : undefined;

  const basePrompt = matchedPreset
    ? matchedPreset.buildPrompt(model)
    : model.starterPrompt;

  if (!cleanQuery || model.name.toLowerCase().includes(cleanQuery.toLowerCase())) {
    return basePrompt;
  }

  return `Goal: ${cleanQuery}\n\n${basePrompt}`;
}
