import { HumanGoal, HumanGoalStep } from '../data/humanGoals';
import { RadarModel } from '../types/radar';
import { routeModels } from './router';
import {
  ToolCapability,
  getCompatibleSwapPool,
  getStepRequiredCapabilities,
  modelHasAnyCapability,
  pickToolForCapabilities,
} from './toolCapabilities';

export type ShuffleWorkflow = HumanGoal & { steps: HumanGoalStep[] };

export interface LoadoutStep {
  stepNumber: 1 | 2 | 3;
  role: string;
  toolId: string;
  model: RadarModel;
  microPrompt: string;
}

export interface DynamicLoadout {
  id: string;
  source: 'shuffle' | 'query' | 'daily' | 'shared';
  label: string;
  summary: string;
  starterPrompt: string;
  steps: LoadoutStep[];
}

export type PromptToken =
  | { kind: 'text'; value: string }
  | { kind: 'placeholder'; key: string; raw: string; fallbackLabel: string };

const TOOL_PROMPT_ALIASES: Record<string, string[]> = {
  'kokoro-piper-tts': ['Kokoro / Piper TTS', 'Kokoro TTS', 'Piper TTS', 'Kokoro'],
  'faster-whisper': ['Whisper / Faster-Whisper', 'Faster-Whisper', 'Whisper'],
  'audacity-openvino': ['Audacity OpenVINO', 'Audacity'],
  'ollama': ['local Ollama model', 'Ollama'],
  'notebooklm': ['NotebookLM'],
  'ideogram-free': ['Ideogram'],
  'google-whisk-imagefx': ['Google Whisk', 'Whisk'],
  'microsoft-designer': ['Microsoft Designer'],
  'kling-ai-free': ['Kling AI'],
  'hailuo-ai-free': ['Hailuo AI'],
  'suno-free': ['Suno'],
  'udio-free': ['Udio'],
  'riffusion': ['Riffusion'],
  'upscayl': ['Upscayl'],
};

const CATEGORY_STEP_ROLES: Record<string, string[]> = {
  'Chat & Research': ['Research & plan', 'Draft & refine', 'Verify details'],
  'Coding & Agents': ['Plan architecture', 'Write & ship code', 'Review & polish'],
  'Image & Video': ['Script & storyboard', 'Generate visuals', 'Upscale final cut'],
  'Music & Audio': ['Script or lyrics', 'Compose audio track', 'Clean & master'],
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function capitalizeGoal(text: string): string {
  const clean = text.trim();
  if (!clean) return 'Custom $0 Stack';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Ensures every loadout starter prompt exposes tappable [bracketed] placeholders
 * so visitors can inspect or customize key details directly before copying.
 */
function ensureCustomizablePrompt(basePrompt: string): string {
  if (/\[[^\]]{2,40}\]/.test(basePrompt)) {
    return basePrompt;
  }
  const clean = basePrompt.trim().replace(/\s*$/, '');
  return `${clean} Tailor it for [your topic] aimed at [target audience].`;
}

/**
 * Dynamically interpolates the actual selected tool names into the Starter Prompt
 * so the prompt ALWAYS matches the exact 3 tools displayed on the Loadout Card.
 */
export function interpolateToolsIntoPrompt(
  basePrompt: string,
  baseModels: RadarModel[],
  activeModels: RadarModel[]
): string {
  let prompt = basePrompt;

  baseModels.forEach((orig, idx) => {
    const actual = activeModels[idx];
    if (!orig || !actual || orig.id === actual.id) return;

    const candidates = Array.from(
      new Set([orig.name, ...(TOOL_PROMPT_ALIASES[orig.id] || [])])
    ).sort((a, b) => b.length - a.length);

    for (const phrase of candidates) {
      const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi');
      if (re.test(prompt)) {
        prompt = prompt.replace(re, actual.name);
        break;
      }
    }
  });

  // Always keep the explicit (Stack: Tool 1 → Tool 2 → Tool 3) chain synchronized
  const activeNames = activeModels.map((m) => m.name);
  const stripped = prompt.replace(/\s*\(Stack:[^)]+\)\.?$/i, '').trim();
  const withDot = /[.!?]$/.test(stripped) ? stripped : `${stripped}.`;
  return `${withDot} (Stack: ${activeNames.join(' → ')})`;
}

export function buildStepMicroPrompt(
  loadoutLabel: string,
  stepRole: string,
  stepNumber: number,
  starterPrompt: string
): string {
  return `Step ${stepNumber} (${stepRole}) for "${loadoutLabel}":\n${starterPrompt}`;
}

export function buildLoadoutFromWorkflow(
  workflow: ShuffleWorkflow,
  allModels: RadarModel[],
  swapOverrides: Record<number, string> = {},
  source: 'shuffle' | 'daily' = 'shuffle'
): DynamicLoadout {
  const baseStarter = ensureCustomizablePrompt(workflow.starterPrompt);

  const rawSteps = workflow.steps.slice(0, 3).map((step, idx) => {
    const originalModel =
      allModels.find((m) => m.id === step.toolId) || allModels[0];
    const overrideId = swapOverrides[idx];
    const overrideModel = overrideId
      ? allModels.find((m) => m.id === overrideId)
      : undefined;

    // Enforce strict capability compatibility on workflow step tools & overrides
    const requiredCaps = getStepRequiredCapabilities(step.role, originalModel);
    const isStrictAudio =
      requiredCaps[0] === 'audio' &&
      !/(pdf|overview|script|notes)/.test(step.role.toLowerCase());
    const isStrictVisual =
      requiredCaps[0] === 'image' || requiredCaps[0] === 'video';
    const isStrictUpscale = requiredCaps[0] === 'upscale';

    const isAllowed = (m: RadarModel) => {
      if (isStrictAudio && m.category !== 'Music & Audio') return false;
      if (isStrictVisual && (m.category !== 'Image & Video' || m.id === 'upscayl')) {
        return false;
      }
      if (isStrictUpscale && m.id !== 'upscayl') return false;
      return modelHasAnyCapability(m, requiredCaps);
    };

    let chosenModel = originalModel;

    if (overrideModel && isAllowed(overrideModel)) {
      chosenModel = overrideModel;
    } else if (!isAllowed(originalModel)) {
      const compatible = pickToolForCapabilities(
        requiredCaps,
        allModels,
        new Set()
      );
      if (compatible) chosenModel = compatible;
    }

    return { step, originalModel, chosenModel };
  });

  const starterPrompt = interpolateToolsIntoPrompt(
    baseStarter,
    rawSteps.map((s) => s.originalModel),
    rawSteps.map((s) => s.chosenModel)
  );

  const steps: LoadoutStep[] = rawSteps.map(({ step, chosenModel }, idx) => {
    const stepNumber = (idx + 1) as 1 | 2 | 3;
    return {
      stepNumber,
      role: step.role,
      toolId: chosenModel.id,
      model: chosenModel,
      microPrompt: buildStepMicroPrompt(
        workflow.label,
        step.role,
        stepNumber,
        starterPrompt
      ),
    };
  });

  return {
    id: `${source}:${workflow.id}`,
    source,
    label: workflow.label,
    summary: workflow.summary,
    starterPrompt,
    steps,
  };
}

/**
 * Reconstructs a playable 3-step $0 loadout from explicit tool IDs
 * (used for `?stack=id1,id2,id3` share links and Saved Loadouts drawer).
 */
export function buildLoadoutFromIds(
  toolIds: string[],
  allModels: RadarModel[],
  options?: {
    label?: string;
    summary?: string;
    starterPrompt?: string;
    swapOverrides?: Record<number, string>;
    source?: 'shared' | 'daily' | 'shuffle';
  }
): DynamicLoadout | null {
  const uniqueIds = Array.from(
    new Set(toolIds.map((id) => id.trim()).filter(Boolean))
  ).slice(0, 3);
  const resolvedBase = uniqueIds
    .map((id) => allModels.find((m) => m.id === id))
    .filter((m): m is RadarModel => Boolean(m));

  if (resolvedBase.length === 0) return null;

  const swapOverrides = options?.swapOverrides || {};
  const activeModels = resolvedBase.map((baseModel, idx) => {
    const chosenId = swapOverrides[idx] || baseModel.id;
    return allModels.find((m) => m.id === chosenId) || baseModel;
  });

  const label =
    options?.label?.trim() ||
    activeModels.map((m) => m.name.split(' ')[0]).join(' → ');
  const rawStarter = ensureCustomizablePrompt(
    options?.starterPrompt ||
      `Run a focused 3-step $0 workflow using ${resolvedBase
        .map((m) => m.name)
        .join(', ')} to complete [your goal] for [target audience].`
  );

  const starterPrompt = interpolateToolsIntoPrompt(
    rawStarter,
    resolvedBase,
    activeModels
  );

  const steps: LoadoutStep[] = activeModels.map((model, idx) => {
    const stepNumber = (idx + 1) as 1 | 2 | 3;
    const roleList =
      CATEGORY_STEP_ROLES[model.category] || [
        'Start & gather',
        'Create & build',
        'Refine & ship',
      ];
    const role = roleList[idx] || `Step ${stepNumber}`;
    return {
      stepNumber,
      role,
      toolId: model.id,
      model,
      microPrompt: buildStepMicroPrompt(label, role, stepNumber, starterPrompt),
    };
  });

  const source = options?.source || 'shared';

  return {
    id: `${source}:${steps.map((s) => s.model.id).join(',')}`,
    source,
    label,
    summary:
      options?.summary ||
      `Shared $0 stack combining ${steps.map((s) => s.model.name).join(' → ')}.`,
    starterPrompt,
    steps,
  };
}

interface RoleBlueprint {
  role: string;
  caps: ToolCapability[];
  preferred?: string[];
}

function getQueryPipelineBlueprint(query: string): RoleBlueprint[] | null {
  const q = query.toLowerCase();

  if (/(upscal|4k|sharpen|enhance.*image)/.test(q)) {
    return [
      { role: 'Generate source art', caps: ['image'], preferred: ['ideogram-free', 'google-whisk-imagefx'] },
      { role: 'Design variations', caps: ['image'], preferred: ['microsoft-designer', 'comfyui'] },
      { role: 'Upscale to 4K', caps: ['upscale'], preferred: ['upscayl'] },
    ];
  }
  if (/(music video)/.test(q)) {
    return [
      { role: 'Compose track', caps: ['audio'], preferred: ['suno-free', 'riffusion', 'udio-free'] },
      { role: 'Animate visuals', caps: ['video'], preferred: ['kling-ai-free', 'hailuo-ai-free'] },
      { role: 'Upscale to 4K', caps: ['upscale'], preferred: ['upscayl'] },
    ];
  }
  if (/(video|film|clip|reel|short|youtube|animate|animation)/.test(q)) {
    return [
      { role: 'Script & hook', caps: ['text', 'research'], preferred: ['claude-free', 'chatgpt-free', 'perplexity-free'] },
      { role: 'Generate video', caps: ['video'], preferred: ['kling-ai-free', 'hailuo-ai-free', 'comfyui'] },
      { role: 'Voice narration', caps: ['audio'], preferred: ['kokoro-piper-tts', 'elevenlabs-free', 'audacity-openvino'] },
    ];
  }
  if (/(podcast|audio|voice|music|song|beat|transcribe|clean)/.test(q)) {
    return [
      { role: 'Outline or script', caps: ['pdf', 'text'], preferred: ['notebooklm', 'claude-free', 'chatgpt-free'] },
      { role: 'Generate audio', caps: ['audio'], preferred: ['suno-free', 'kokoro-piper-tts', 'riffusion', 'udio-free'] },
      { role: 'Clean & master audio', caps: ['audio'], preferred: ['audacity-openvino', 'faster-whisper'] },
    ];
  }
  if (/(logo|design|image|photo|poster|art|brand|thumbnail)/.test(q)) {
    return [
      { role: 'Brainstorm direction', caps: ['text', 'research'], preferred: ['claude-free', 'chatgpt-free', 'perplexity-free'] },
      { role: 'Generate visual assets', caps: ['image'], preferred: ['ideogram-free', 'google-whisk-imagefx', 'microsoft-designer'] },
      { role: 'Upscale crisp PNG', caps: ['upscale'], preferred: ['upscayl'] },
    ];
  }
  if (/(pdf|study|notes|research|summarize|essay|paper|book)/.test(q)) {
    return [
      { role: 'Parse & digest PDF', caps: ['pdf', 'research'], preferred: ['notebooklm', 'marker-pdf', 'docling', 'elicit'] },
      { role: 'Draft key takeaways', caps: ['text'], preferred: ['claude-free', 'chatgpt-free', 'deepseek-chat'] },
      { role: 'Fact-check sources', caps: ['research'], preferred: ['perplexity-free', 'elicit', 'duck-ai'] },
    ];
  }
  if (/(code|app|web|site|game|python|script|bot|api|software)/.test(q)) {
    return [
      { role: 'Plan architecture', caps: ['text', 'code'], preferred: ['google-ai-studio', 'claude-free', 'deepseek-chat'] },
      { role: 'Write & ship code', caps: ['code'], preferred: ['freebuff', 'cline-openrouter-free', 'opencode', 'dyad'] },
      { role: 'Automate or deploy', caps: ['code'], preferred: ['cloudflare-workers-ai', 'n8n', 'github-copilot-free'] },
    ];
  }
  if (/(private|offline|local|anonymous|privacy)/.test(q)) {
    return [
      { role: 'Private chat', caps: ['text'], preferred: ['duck-ai', 'kontiki', 'ollama'] },
      { role: 'Run offline model', caps: ['text', 'code'], preferred: ['ollama', 'lm-studio', 'jan-ai'] },
      { role: 'Local PDF notes', caps: ['pdf'], preferred: ['anythingllm', 'gpt4all', 'marker-pdf'] },
    ];
  }
  return null;
}

/**
 * Generates a real-time 3-step $0 AI Loadout from any user search query,
 * strictly enforcing role-based tool capability matching.
 */
export function buildLoadoutFromQuery(
  query: string,
  allModels: RadarModel[],
  swapOverrides: Record<number, string> = {}
): DynamicLoadout | null {
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;

  const blueprint = getQueryPipelineBlueprint(trimmed);
  const usedIds = new Set<string>();
  const baseModels: RadarModel[] = [];
  const roles: string[] = [];

  if (blueprint) {
    for (const slot of blueprint) {
      const match = pickToolForCapabilities(
        slot.caps,
        allModels,
        usedIds,
        slot.preferred || []
      );
      if (match) {
        baseModels.push(match);
        usedIds.add(match.id);
        roles.push(slot.role);
      }
    }
  } else {
    const ranked = routeModels(allModels, trimmed).map((r) => r.model);
    if (ranked.length === 0) return null;

    const usedCategories = new Set<string>();
    baseModels.push(ranked[0]);
    usedIds.add(ranked[0].id);
    usedCategories.add(ranked[0].category);

    for (const model of ranked) {
      if (baseModels.length >= 3) break;
      if (usedIds.has(model.id)) continue;
      if (!usedCategories.has(model.category)) {
        baseModels.push(model);
        usedIds.add(model.id);
        usedCategories.add(model.category);
      }
    }
    for (const model of ranked) {
      if (baseModels.length >= 3) break;
      if (!usedIds.has(model.id)) {
        baseModels.push(model);
        usedIds.add(model.id);
      }
    }

    const fallbacks = ['perplexity-free', 'notebooklm', 'duck-ai', 'google-ai-studio'];
    for (const id of fallbacks) {
      if (baseModels.length >= 3) break;
      const model = allModels.find((m) => m.id === id);
      if (model && !usedIds.has(model.id)) {
        baseModels.push(model);
        usedIds.add(model.id);
      }
    }

    const primaryRoles =
      CATEGORY_STEP_ROLES[baseModels[0]?.category || ''] || [
        'Plan & outline',
        'Create & generate',
        'Refine & ship',
      ];
    baseModels.forEach((_, idx) => roles.push(primaryRoles[idx] || `Step ${idx + 1}`));
  }

  if (baseModels.length === 0) return null;

  const activeModels = baseModels.slice(0, 3).map((baseModel, idx) => {
    const chosenId = swapOverrides[idx] || baseModel.id;
    return allModels.find((m) => m.id === chosenId) || baseModel;
  });

  const label = capitalizeGoal(trimmed);
  const basePrompt = `Help me ${trimmed.toLowerCase()} for [your topic] tailored to [target audience]. Run it step-by-step using ${baseModels
    .map((m) => m.name)
    .join(' → ')} and finish with [desired outcome].`;
  const starterPrompt = interpolateToolsIntoPrompt(
    basePrompt,
    baseModels.slice(0, 3),
    activeModels
  );

  const steps: LoadoutStep[] = activeModels.map((model, idx) => {
    const stepNumber = (idx + 1) as 1 | 2 | 3;
    const role = roles[idx] || `Step ${stepNumber}`;
    return {
      stepNumber,
      role,
      toolId: model.id,
      model,
      microPrompt: buildStepMicroPrompt(label, role, stepNumber, starterPrompt),
    };
  });

  return {
    id: `query:${trimmed.toLowerCase()}`,
    source: 'query',
    label,
    summary: `Custom 3-step $0 workflow matched live from ${allModels.length} verified tools.`,
    starterPrompt,
    steps,
  };
}

/**
 * Returns the next strictly role-compatible verified $0 alternative for a step.
 * NEVER falls back to incompatible categories (e.g. ChatGPT on Upscale or
 * Microsoft Designer on Compose track).
 */
export function getNextSwapToolId(
  currentModel: RadarModel,
  allModels: RadarModel[],
  otherStepIds: Set<string>,
  stepRole = ''
): string {
  const pool = getCompatibleSwapPool(
    stepRole,
    currentModel,
    allModels,
    otherStepIds
  );

  if (pool.length <= 1) {
    return currentModel.id;
  }

  const idx = pool.findIndex((m) => m.id === currentModel.id);
  const next = pool[(idx + 1) % pool.length];
  return next.id;
}

/**
 * Splits a prompt string into plain text chunks and tappable [placeholder] tokens.
 */
export function parsePromptTokens(prompt: string): PromptToken[] {
  const regex = /\[([^\]]{2,40})\]/g;
  const tokens: PromptToken[] = [];
  let lastIndex = 0;
  let occurrenceMap: Record<string, number> = {};
  let match: RegExpExecArray | null;

  while ((match = regex.exec(prompt)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: prompt.slice(lastIndex, match.index) });
    }
    const label = match[1].trim();
    const count = (occurrenceMap[label] || 0) + 1;
    occurrenceMap[label] = count;
    const key = count === 1 ? label : `${label}__${count}`;
    tokens.push({
      kind: 'placeholder',
      key,
      raw: match[0],
      fallbackLabel: label,
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < prompt.length) {
    tokens.push({ kind: 'text', value: prompt.slice(lastIndex) });
  }

  return tokens;
}

export function resolveCustomizedPrompt(
  prompt: string,
  values: Record<string, string>
): string {
  return parsePromptTokens(prompt)
    .map((tok) => {
      if (tok.kind === 'text') return tok.value;
      const custom = values[tok.key]?.trim();
      return custom ? custom : tok.raw;
    })
    .join('');
}
