import { HumanGoal, HumanGoalStep } from '../data/humanGoals';
import { RadarModel } from '../types/radar';
import { routeModels } from './router';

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

const CATEGORY_STEP_ROLES: Record<string, string[]> = {
  'Chat & Research': ['Research & plan', 'Draft & refine', 'Verify details'],
  'Coding & Agents': ['Plan architecture', 'Write & ship code', 'Review & polish'],
  'Image & Video': ['Script & storyboard', 'Generate visuals', 'Polish final cut'],
  'Music & Audio': ['Write lyrics or script', 'Generate audio track', 'Clean & master'],
};

function capitalizeGoal(text: string): string {
  const clean = text.trim();
  if (!clean) return 'Custom $0 Stack';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * Ensures every loadout starter prompt exposes tappable [bracketed] placeholders
 * so visitors can inspect or customize key details directly before copying.
 */
function ensureCustomizablePrompt(
  basePrompt: string,
  goalLabel: string
): string {
  if (/\[[^\]]{2,40}\]/.test(basePrompt)) {
    return basePrompt;
  }
  const clean = basePrompt.trim().replace(/\s*$/, '');
  return `${clean} Tailor it for [your topic] aimed at [target audience].`;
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
  const starterPrompt = ensureCustomizablePrompt(
    workflow.starterPrompt,
    workflow.label
  );

  const steps: LoadoutStep[] = workflow.steps.slice(0, 3).map((step, idx) => {
    const chosenId = swapOverrides[idx] || step.toolId;
    const model =
      allModels.find((m) => m.id === chosenId) ||
      allModels.find((m) => m.id === step.toolId) ||
      allModels[0];
    const stepNumber = (idx + 1) as 1 | 2 | 3;
    return {
      stepNumber,
      role: step.role,
      toolId: model.id,
      model,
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
  const label =
    options?.label?.trim() ||
    resolvedBase.map((m) => m.name.split(' ')[0]).join(' → ');
  const starterPrompt = ensureCustomizablePrompt(
    options?.starterPrompt ||
      `Run a focused 3-step $0 workflow using ${resolvedBase
        .map((m) => m.name)
        .join(', ')} to complete [your goal] for [target audience].`,
    label
  );

  const steps: LoadoutStep[] = resolvedBase.map((baseModel, idx) => {
    const chosenId = swapOverrides[idx] || baseModel.id;
    const model = allModels.find((m) => m.id === chosenId) || baseModel;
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

function inferPipelineRoles(
  query: string,
  pickedModels: RadarModel[]
): string[] {
  const q = query.toLowerCase();
  if (/(video|film|clip|reel|short|youtube|animate|animation)/.test(q)) {
    return ['Script & hook', 'Generate visuals', 'Finish & audio'];
  }
  if (/(podcast|audio|voice|music|song|beat|transcribe|clean)/.test(q)) {
    return ['Outline & script', 'Generate audio', 'Edit & clean up'];
  }
  if (/(code|app|web|site|game|python|script|bot|api|software)/.test(q)) {
    return ['Plan & prompt', 'Write & build code', 'Test & refine'];
  }
  if (/(logo|design|image|photo|poster|art|brand|thumbnail)/.test(q)) {
    return ['Brainstorm direction', 'Generate visual assets', 'Refine & export'];
  }
  if (/(pdf|study|notes|research|summarize|essay|paper|book|write)/.test(q)) {
    return ['Digest & research', 'Draft key points', 'Polish & fact-check'];
  }
  const primaryCategory = pickedModels[0]?.category || '';
  return (
    CATEGORY_STEP_ROLES[primaryCategory] || [
      'Plan & outline',
      'Create & generate',
      'Refine & ship',
    ]
  );
}

/**
 * Generates a real-time 3-step $0 AI Loadout from any user search query,
 * prioritizing diversity across tool categories when helpful.
 */
export function buildLoadoutFromQuery(
  query: string,
  allModels: RadarModel[],
  swapOverrides: Record<number, string> = {}
): DynamicLoadout | null {
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;

  const ranked = routeModels(allModels, trimmed).map((r) => r.model);
  if (ranked.length === 0) return null;

  const picked: RadarModel[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  // Pass 1: strongest match first
  picked.push(ranked[0]);
  usedIds.add(ranked[0].id);
  usedCategories.add(ranked[0].category);

  // Pass 2: encourage complementary tools across categories when available
  for (const model of ranked) {
    if (picked.length >= 3) break;
    if (usedIds.has(model.id)) continue;
    if (!usedCategories.has(model.category)) {
      picked.push(model);
      usedIds.add(model.id);
      usedCategories.add(model.category);
    }
  }

  // Pass 3: fill any remaining slots with highest-scoring matches
  for (const model of ranked) {
    if (picked.length >= 3) break;
    if (!usedIds.has(model.id)) {
      picked.push(model);
      usedIds.add(model.id);
    }
  }

  // Pass 4: ensure a full 3-step pipeline using dependable generalist tools
  if (picked.length < 3) {
    const fallbacks = ['perplexity-free', 'notebooklm', 'duck-ai', 'google-ai-studio'];
    for (const id of fallbacks) {
      if (picked.length >= 3) break;
      const model = allModels.find((m) => m.id === id);
      if (model && !usedIds.has(model.id)) {
        picked.push(model);
        usedIds.add(model.id);
      }
    }
  }

  const label = capitalizeGoal(trimmed);
  const roles = inferPipelineRoles(trimmed, picked);
  const starterPrompt = `Help me ${trimmed.toLowerCase()} for [your topic] tailored to [target audience]. Keep the plan practical, free-tier friendly, and broken into 3 clear steps ending with [desired outcome].`;

  const steps: LoadoutStep[] = picked.slice(0, 3).map((baseModel, idx) => {
    const chosenId = swapOverrides[idx] || baseModel.id;
    const model = allModels.find((m) => m.id === chosenId) || baseModel;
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
 * Returns the next verified $0 alternative for a given step, preferring
 * same-category tools while avoiding duplicates of the other steps.
 */
export function getNextSwapToolId(
  currentModel: RadarModel,
  allModels: RadarModel[],
  otherStepIds: Set<string>
): string {
  const sameCategory = allModels.filter(
    (m) => m.category === currentModel.category && !otherStepIds.has(m.id)
  );
  const pool =
    sameCategory.length > 1
      ? sameCategory
      : allModels.filter((m) => !otherStepIds.has(m.id));

  if (pool.length <= 1) return currentModel.id;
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
