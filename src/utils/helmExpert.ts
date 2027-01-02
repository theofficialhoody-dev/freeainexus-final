import { SHUFFLE_WORKFLOWS } from '../data/humanGoals';
import { RadarModel } from '../types/radar';
import {
  DynamicLoadout,
  ShuffleWorkflow,
  buildLoadoutFromIds,
  buildLoadoutFromQuery,
  buildLoadoutFromWorkflow,
} from './loadoutBuilder';
import {
  getLimitNote,
  getVerifiedDate,
  hasFreeApiTool,
  isOpenSourceTool,
} from './toolTrust';

export interface HelmToolCitation {
  model: RadarModel;
  limitNote: string;
  verifiedDate: string;
  catchNote?: string;
}

export interface HelmAnswer {
  id: string;
  verdict: string;
  stack?: DynamicLoadout | null;
  citations: HelmToolCitation[];
  suggestedAction?: 'rescue' | 'index-no-signup' | 'index-free-api';
  tags: string[];
}

export const HELM_STARTER_CHIPS = [
  "Explain like I'm new to AI",
  '⚡ Best unlimited no-login AI?',
  '🎬 Build a zero-cost video stack',
  '🛡️ Rescue me from a rate limit',
  '🔑 Which tools give free API keys?',
] as const;

const TOOL_ALIASES: Record<string, string[]> = {
  'claude-free': ['claude', 'anthropic'],
  'chatgpt-free': ['chatgpt', 'gpt', 'openai'],
  'perplexity-free': ['perplexity'],
  'deepseek-chat': ['deepseek'],
  'duck-ai': ['duck', 'duck.ai', 'duckduckgo'],
  'google-ai-studio': ['ai studio', 'gemini api', 'google ai studio'],
  'google-gemini-web': ['gemini'],
  'notebooklm': ['notebooklm', 'notebook lm'],
  'freebuff': ['freebuff'],
  'cline-openrouter-free': ['cline'],
  'openrouter-free': ['openrouter'],
  'groqcloud-free': ['groq', 'groqcloud'],
  'cloudflare-workers-ai': ['cloudflare', 'workers ai'],
  'kling-ai-free': ['kling'],
  'hailuo-ai-free': ['hailuo'],
  'ideogram-free': ['ideogram'],
  'suno-free': ['suno'],
  'udio-free': ['udio'],
  'riffusion': ['riffusion'],
  'ollama': ['ollama'],
  'upscayl': ['upscayl'],
  'faster-whisper': ['whisper', 'faster-whisper'],
  'audacity-openvino': ['audacity'],
  'kokoro-piper-tts': ['kokoro', 'piper'],
  'n8n': ['n8n'],
  'dify': ['dify'],
};

function stripLeadingEmoji(input: string): string {
  return input.replace(/^[^\p{L}\p{N}]+/u, '').trim();
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'what',
  'whats',
  'how',
  'can',
  'best',
  'free',
  'zero',
  'cost',
  'give',
  'gives',
  'which',
  'tools',
  'tool',
  'want',
  'need',
  'make',
  'build',
  'using',
  'without',
  'into',
  'about',
  'does',
  'there',
  'really',
  'catch',
  'limit',
  'limits',
  'me',
  'my',
  'an',
  'is',
  'are',
  'on',
  'in',
  'to',
  'of',
  'ai',
  'stack',
  'workflow',
  'prompt',
  'zero-cost',
]);

function meaningfulTokens(text: string): string[] {
  return tokenize(text).filter((t) => !STOP_WORDS.has(t));
}

function toCitation(model: RadarModel): HelmToolCitation {
  return {
    model,
    limitNote: getLimitNote(model),
    verifiedDate: getVerifiedDate(model),
    catchNote: model.limitations?.[0],
  };
}

function matchWorkflowTemplate(query: string): ShuffleWorkflow | null {
  const q = query.toLowerCase();
  const qTokens = meaningfulTokens(q);
  if (qTokens.length === 0) return null;

  const directHints: Array<{ pattern: RegExp; id: string }> = [
    { pattern: /\b(podcast|pdf.*audio|pdf.*podcast)\b/, id: 'turn-pdf-into-cited-podcast' },
    { pattern: /\b(rocket|physics|apogee)\b/, id: 'build-a-rocket' },
    { pattern: /\b(logo|brand mark)\b/, id: 'design-a-brand-logo' },
    { pattern: /\b(game|retro|arcade|pixel)\b/, id: 'code-a-retro-game' },
    { pattern: /\b(short film|screenplay|movie script|film script)\b/, id: 'write-a-short-film-script' },
    { pattern: /\b(clean.*audio|denoise|noise removal)\b/, id: 'clean-up-audio-tracks' },
    { pattern: /\b(youtube|thumbnail|faceless)\b/, id: 'launch-a-youtube-channel' },
    { pattern: /\b(full-stack|fullstack|website|web app|landing page|saas|app)\b/, id: 'code-a-full-stack-app' },
    { pattern: /\b(lo-?fi|album|beat|hip-?hop)\b/, id: 'make-a-lo-fi-album' },
    { pattern: /\b(automation|workflow|zapier|agent pipeline)\b/, id: 'build-an-ai-automation' },
    { pattern: /\b(side hustle|business idea|monetize)\b/, id: 'launch-a-side-hustle' },
    { pattern: /\b(voice assistant|offline voice|jarvis)\b/, id: 'build-a-private-voice-assistant' },
    { pattern: /\b(book|novella|novel|story|illustrate)\b/, id: 'write-and-illustrate-a-book' },
    { pattern: /\b(music video|lyric video|mv)\b/, id: 'make-a-music-video' },
  ];

  for (const hint of directHints) {
    if (hint.pattern.test(q)) {
      const hit = SHUFFLE_WORKFLOWS.find((w) => w.id === hint.id);
      if (hit) return hit;
    }
  }

  let best: { wf: ShuffleWorkflow; score: number } | null = null;
  for (const wf of SHUFFLE_WORKFLOWS) {
    const hay = `${wf.label} ${wf.summary} ${wf.steps.map((s) => s.role).join(' ')}`.toLowerCase();
    let score = 0;
    for (const t of qTokens) {
      if (hay.includes(t)) score += wf.label.toLowerCase().includes(t) ? 3 : 1;
    }
    if (score >= 2 && (!best || score > best.score)) {
      best = { wf, score };
    }
  }

  return best?.wf || null;
}

function findDirectToolMatches(query: string, models: RadarModel[]): RadarModel[] {
  const q = query.toLowerCase();
  const scored: Array<{ model: RadarModel; score: number }> = [];

  for (const m of models) {
    let score = 0;
    const nameLower = m.name.toLowerCase();
    if (q.includes(nameLower)) score += 10;

    const aliases = TOOL_ALIASES[m.id] || [];
    for (const alias of aliases) {
      const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(q)) score += 8;
    }

    if (score > 0) {
      scored.push({ model: m, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((s) => s.model);
}

function scoreTools(
  query: string,
  models: RadarModel[],
  filters: { noSignup?: boolean; local?: boolean; openSource?: boolean; freeApi?: boolean; unlimited?: boolean }
): RadarModel[] {
  const tokens = meaningfulTokens(query);
  const scored: Array<{ model: RadarModel; score: number }> = [];

  for (const m of models) {
    if (filters.noSignup && !m.noSignup) continue;
    if (filters.local && !m.runsLocally) continue;
    if (filters.openSource && !isOpenSourceTool(m)) continue;
    if (filters.freeApi && !hasFreeApiTool(m)) continue;

    let score = m.status === 'green' ? 3 : 1;
    const text = [
      m.name,
      m.category,
      m.purpose,
      m.freeReality,
      m.limitNote || '',
      m.freeTierDetails || '',
      ...(m.keywords || []),
    ]
      .join(' ')
      .toLowerCase();

    if (filters.unlimited && /unlimited|no.*cap|no.*quota|local/i.test(text)) {
      score += 4;
    }
    if (m.noSignup) score += 1;

    for (const tok of tokens) {
      if (m.name.toLowerCase().includes(tok)) score += 5;
      else if (m.category.toLowerCase().includes(tok)) score += 3;
      else if ((m.keywords || []).some((k) => k.toLowerCase().includes(tok))) score += 3;
      else if (text.includes(tok)) score += 1.5;
    }

    scored.push({ model: m, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((s) => s.model);
}

function enforceNoSignupOnLoadout(
  loadout: DynamicLoadout,
  models: RadarModel[]
): DynamicLoadout {
  const swapOverrides: Record<number, string> = {};
  const used = new Set<string>();
  const noSignupPool = models.filter((m) => m.noSignup);

  loadout.steps.forEach((step, idx) => {
    if (step.model.noSignup) {
      used.add(step.model.id);
      return;
    }
    const sameCat = noSignupPool.find(
      (m) => m.category === step.model.category && !used.has(m.id)
    );
    const fallback = noSignupPool.find((m) => !used.has(m.id));
    const pick = sameCat || fallback;
    if (pick) {
      swapOverrides[idx] = pick.id;
      used.add(pick.id);
    }
  });

  const ids = loadout.steps.map((s, idx) => swapOverrides[idx] || s.model.id);
  const rebuilt = buildLoadoutFromIds(ids, models, {
    label: `${loadout.label} (No Login)`,
    summary: `Zero-account twist on ${loadout.label}.`,
    source: 'shuffle',
  });
  return rebuilt || loadout;
}

/**
 * 100% client-side, zero-API-key expert resolver for FreeAI Nexus's 76 audited tools
 * and 14 Loadout templates. Executes synchronously in <10ms.
 */
export function resolveHelmQuery(
  rawQuery: string,
  models: RadarModel[],
  lastChecked = '2027-01-01'
): HelmAnswer {
  const clean = stripLeadingEmoji(rawQuery);
  const q = clean.toLowerCase();
  const id = `helm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const auditLabel = 'Jan 1, 2027';

  const wantsNoSignup = /\b(no[\s-]?login|no[\s-]?sign[\s-]?up|without\s+login|without\s+account|zero[\s-]?login|anonymous|no\s+account)\b/.test(q);
  const wantsLocal = /\b(local|offline|on[\s-]?device|my\s+laptop|self[\s-]?host)\b/.test(q);
  const wantsOpenSource = /\b(open[\s-]?source|mit\b|apache|foss|self[\s-]?host)\b/.test(q);
  const wantsFreeApi = /\b(free\s+api|api\s+key|api\s+keys|endpoint|sdk|gemini\s+api|openrouter)\b/.test(q);
  const wantsUnlimited = /\b(unlimited|no\s+cap|no\s+limit|never\s+caps|infinite)\b/.test(q);
  const wantsRescue = /\b(rescue|rate[\s-]?limit|hit\s+(my|a|the)?\s*limit|out\s+of\s+messages|quota|capped|locked\s+out|backup|alternative)\b/.test(q);
  const wantsBeginner = /\b(new\s+to\s+ai|explain\s+like|beginner|eli5|plain\s+english|no\s+jargon|simple\s+terms|first\s+time|where\s+do\s+i\s+start)\b/.test(q);
  const wantsCatch = /\b(catch|limitation|downside|drawback|fine\s+print|really\s+free|scam|paywall|cap|quota|limit)\b/.test(q);
  const wantsVideo = /\b(video|animate|clip|reel|short|tiktok|film)\b/.test(q);
  const wantsMusic = /\b(music|song|beat|audio|lo-?fi|voice|tts|podcast)\b/.test(q);
  const wantsCode = /\b(code|coding|dev|ide|agent|website|web\s+app|app|react|python)\b/.test(q);

  // 0) Plain-English beginner explainer (zero jargon)
  if (wantsBeginner) {
    const starterIds = ['duck-ai', 'notebooklm', 'ideogram-free'];
    const starters = starterIds
      .map((sid) => models.find((m) => m.id === sid))
      .filter((m): m is RadarModel => Boolean(m));
    const stack = buildLoadoutFromIds(
      starters.map((s) => s.id),
      models,
      {
        label: 'Easy First $0 Stack',
        summary: 'Three friendly, no-jargon tools to try in 2 minutes.',
        source: 'shuffle',
      }
    );
    return {
      id,
      verdict:
        "Welcome! Think of AI tools like helpful apps you just talk to in normal English—no coding, no credit card. Pick a goal on the Build screen, tap Copy Starter Prompt, open Step 01, and paste. Here are the 3 easiest free ones to start with (all checked Jan 1, 2027):",
      stack,
      citations: starters.map(toCitation),
      suggestedAction: 'index-no-signup',
      tags: ['Beginner Friendly', 'Zero Jargon', `Verified ${auditLabel}`],
    };
  }

  // 1) Rescue / Rate-limit emergency
  if (wantsRescue) {
    const directHits = findDirectToolMatches(q, models);
    const excludeId = directHits[0]?.id;
    const backupIds = ['deepseek-chat', 'duck-ai', 'freebuff', 'google-ai-studio', 'ollama']
      .filter((bid) => bid !== excludeId)
      .slice(0, 3);
    const backups = backupIds
      .map((bid) => models.find((m) => m.id === bid))
      .filter((m): m is RadarModel => Boolean(m));
    const stack = buildLoadoutFromIds(
      backups.map((b) => b.id),
      models,
      {
        label: 'Rate-Limit Rescue Kit',
        summary: 'Zero-card backups ready the second a quota hits.',
        source: 'shuffle',
      }
    );
    return {
      id,
      verdict: excludeId
        ? `Rate-limited on ${directHits[0].name}? Classic. Hop straight to these audited $0 backups — no credit card required (audited ${auditLabel}).`
        : `Quota wall? Don't pay a cent. I queued 3 audited $0 backups with generous/unlimited caps (last checked ${lastChecked}).`,
      stack,
      citations: backups.map(toCitation),
      suggestedAction: 'rescue',
      tags: ['Rescue Mode', `${backups.length} Backups`, `Verified ${auditLabel}`],
    };
  }

  // 2) Free API Keys lookup
  if (wantsFreeApi) {
    const apiTools = scoreTools(q, models, { freeApi: true, noSignup: wantsNoSignup }).slice(0, 4);
    const stack = buildLoadoutFromIds(
      apiTools.slice(0, 3).map((t) => t.id),
      models,
      {
        label: 'Free API Builder Stack',
        summary: 'Genuine free developer API keys with zero credit card.',
        source: 'shuffle',
      }
    );
    return {
      id,
      verdict: `Skip the billing screen: ${models.filter(hasFreeApiTool).length} tools on the Nexus hand out real free API keys. Top picks audited ${auditLabel}:`,
      stack,
      citations: apiTools.map(toCitation),
      suggestedAction: 'index-free-api',
      tags: ['Free API', `${models.filter(hasFreeApiTool).length} Total`, `Verified ${auditLabel}`],
    };
  }

  // 3) Direct Tool Catch / Audit Lookup (e.g. "what's the catch with Claude?")
  const directTools = findDirectToolMatches(q, models);
  if (directTools.length > 0 && (wantsCatch || (!wantsVideo && !wantsMusic && !wantsCode && q.split(/\s+/).length <= 8))) {
    const target = directTools[0];
    const alt = models.find(
      (m) => m.id !== target.id && m.category === target.category && (m.noSignup || m.status === 'green')
    );
    const stack = alt
      ? buildLoadoutFromIds([target.id, alt.id], models, {
          label: `${target.name} + Backup`,
          summary: `Start on ${target.name}, flip to ${alt.name} if capped.`,
          source: 'shuffle',
        })
      : null;

    const catchLine = target.limitations?.[0]
      ? ` The catch: ${target.limitations[0]}`
      : '';
    return {
      id,
      verdict: `${target.name} is audited at "${getLimitNote(target)}" (Verified ${auditLabel}).${catchLine}`,
      stack,
      citations: [target, ...(alt ? [alt] : [])].map(toCitation),
      tags: [target.category, getLimitNote(target), `Verified ${auditLabel}`],
    };
  }

  // 4) Specific Video stack chip / request (when not targeting music video/short film/youtube)
  if (wantsVideo && !/\b(music\s+video|short\s+film|screenplay|youtube)\b/.test(q)) {
    const ids = wantsNoSignup
      ? ['duck-ai', 'kling-ai-free', 'upscayl']
      : ['claude-free', 'kling-ai-free', 'kokoro-piper-tts'];
    const picked = ids
      .map((mid) => models.find((m) => m.id === mid))
      .filter((m): m is RadarModel => Boolean(m));
    const stack = buildLoadoutFromIds(
      picked.map((p) => p.id),
      models,
      {
        label: wantsNoSignup ? 'Zero-Login Video Stack' : 'Zero-Cost Video Stack',
        summary: 'Script, animate, and narrate/upscale for $0.',
        source: 'shuffle',
      }
    );
    return {
      id,
      verdict: `Lights, camera, $0 budget. Chain these 3 tools to go from hook to animated clip without touching a subscription:`,
      stack,
      citations: picked.map(toCitation),
      tags: ['Video Pipeline', '$0 Verified', `Verified ${auditLabel}`],
    };
  }

  // 5) Matched curated 14-workflow template (goals like "build a website", "make a podcast", etc.)
  const matchedWf = matchWorkflowTemplate(q);
  if (matchedWf && !(wantsNoSignup && q.split(/\s+/).length <= 5)) {
    let stack = buildLoadoutFromWorkflow(matchedWf, models, {}, 'shuffle');
    if (wantsNoSignup) {
      stack = enforceNoSignupOnLoadout(stack, models);
    }
    return {
      id,
      verdict: wantsNoSignup
        ? `Got you — zero accounts needed. I remixed "${matchedWf.label}" into a no-login 3-step stack:`
        : `Easy $0 win. "${matchedWf.label}" is ready to roll — load it straight into your Build stage:`,
      stack,
      citations: stack.steps.map((s) => toCitation(s.model)),
      tags: [
        wantsNoSignup ? 'No Sign-Up' : 'Playable Stack',
        `${stack.steps.length} Steps`,
        `Verified ${auditLabel}`,
      ],
    };
  }

  // 6) Constraint-only queries ("Best unlimited no-login AI?", "open source coding", "offline AI")
  if (wantsNoSignup || wantsLocal || wantsOpenSource || wantsUnlimited) {
    const allMatches = scoreTools(q, models, {
      noSignup: wantsNoSignup,
      local: wantsLocal,
      openSource: wantsOpenSource,
      unlimited: wantsUnlimited,
    });

    // Prefer diverse categories when the user asks a broad constraint question
    let picked: RadarModel[] = [];
    if (!wantsCode && !wantsMusic && !wantsVideo) {
      const seenCats = new Set<string>();
      for (const m of allMatches) {
        if (picked.length >= 3) break;
        if (!seenCats.has(m.category)) {
          picked.push(m);
          seenCats.add(m.category);
        }
      }
      for (const m of allMatches) {
        if (picked.length >= 3) break;
        if (!picked.some((p) => p.id === m.id)) picked.push(m);
      }
    } else {
      picked = allMatches.slice(0, 3);
    }
    const matches = [...picked, ...allMatches.filter((m) => !picked.some((p) => p.id === m.id))].slice(0, 4);
    const labelBits = [
      wantsNoSignup && 'No-Login',
      wantsLocal && 'Offline',
      wantsOpenSource && 'Open-Source',
      wantsUnlimited && 'Unlimited',
    ].filter(Boolean);
    const stackLabel = `${labelBits.join(' ') || 'Verified'} $0 Stack`;

    const stack =
      picked.length > 0
        ? buildLoadoutFromIds(
            picked.map((m) => m.id),
            models,
            {
              label: stackLabel,
              summary: `Built from live ${models.length}-tool audit filters.`,
              source: 'shuffle',
            }
          )
        : null;

    const filterCount = models.filter((m) => {
      if (wantsNoSignup && !m.noSignup) return false;
      if (wantsLocal && !m.runsLocally) return false;
      if (wantsOpenSource && !isOpenSourceTool(m)) return false;
      return true;
    }).length;

    return {
      id,
      verdict: `Zero forms, zero cards. Found ${filterCount} audited matches — here are my top picks (Verified ${auditLabel}):`,
      stack,
      citations: matches.map(toCitation),
      suggestedAction: wantsNoSignup ? 'index-no-signup' : undefined,
      tags: [...labelBits.map(String), `${filterCount} Matches`, `Verified ${auditLabel}`],
    };
  }

  // 7) Music / generic goal fallback via live query loadout builder
  const liveStack = buildLoadoutFromQuery(clean, models);
  const scored = scoreTools(q, models, {}).slice(0, 3);

  if (liveStack) {
    return {
      id,
      verdict: `Assembled this custom 3-step $0 loadout from ${models.length} audited tools (Verified ${auditLabel}). Tap Load into Build Stage to run it:`,
      stack: liveStack,
      citations: liveStack.steps.map((s) => toCitation(s.model)),
      tags: ['Custom Stack', `${liveStack.steps.length} Steps`, `Verified ${auditLabel}`],
    };
  }

  return {
    id,
    verdict: `Didn't catch the exact tool name, so I pulled the strongest $0 workhorses from our ${models.length}-tool audit (${auditLabel}). Try asking about a goal or a tool's catch!`,
    stack: null,
    citations: scored.map(toCitation),
    tags: [`${models.length} Audited`, `Verified ${auditLabel}`],
  };
}
