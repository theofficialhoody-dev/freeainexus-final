import { RadarModel } from '../types/radar';

export type ToolCapability =
  | 'text'
  | 'research'
  | 'code'
  | 'image'
  | 'audio'
  | 'video'
  | 'upscale'
  | 'pdf';

/**
 * Exhaustive true-capability map for all 76 verified free tools in models.json.
 * Enforces strict role-based Shuffle and per-step Swap compatibility.
 */
export const TOOL_CAPABILITIES: Record<string, ToolCapability[]> = {
  // Coding, Agents, APIs & Automation
  freebuff: ['code'],
  'google-ai-studio': ['code', 'text', 'research'],
  'cline-openrouter-free': ['code'],
  'github-copilot-free': ['code'],
  'rea-reverse-engineer': ['code'],
  aider: ['code'],
  opencode: ['code'],
  'roo-code': ['code'],
  'continue-dev': ['code'],
  'goose-block': ['code'],
  openhands: ['code'],
  dyad: ['code'],
  'zed-editor': ['code'],
  'tabby-ml': ['code'],
  'google-antigravity': ['code'],
  'devin-desktop': ['code'],
  'google-colab': ['code'],
  'browser-use': ['code'],
  'ui-tars': ['code'],
  'langchain-langgraph': ['code'],
  llamaindex: ['code', 'pdf', 'research'],
  flowise: ['code'],
  crewai: ['code'],
  n8n: ['code'],
  dify: ['code'],
  activepieces: ['code'],
  'fabric-miessler': ['code', 'text'],
  'openrouter-free': ['code', 'text'],
  'groqcloud-free': ['code', 'text'],
  'cloudflare-workers-ai': ['code', 'text'],
  'nvidia-nim': ['code', 'text'],
  'mistral-experiment': ['code', 'text'],
  'cohere-trial': ['code', 'text', 'research'],
  'nous-portal': ['code', 'text'],
  'sambanova-cloud': ['code', 'text'],
  'zai-glm': ['code', 'text'],
  'llama-cpp': ['code'],
  vllm: ['code'],
  litellm: ['code'],
  'hugging-face': ['code', 'research'],

  // Local LLM Runners & Chat UIs
  ollama: ['text', 'code'],
  'lm-studio': ['text', 'code'],
  localai: ['text', 'code'],
  'open-webui': ['text'],
  'jan-ai': ['text'],
  gpt4all: ['text', 'pdf'],
  koboldcpp: ['text'],
  anythingllm: ['text', 'pdf', 'research'],

  // Chat, Research & PDF Digestion
  notebooklm: ['pdf', 'research', 'text'],
  'duck-ai': ['text', 'research'],
  'deepseek-chat': ['text', 'research', 'code'],
  'perplexity-free': ['research', 'text'],
  'perplexity-comet': ['research', 'text'],
  'chatgpt-free': ['text', 'research', 'code'],
  'claude-free': ['text', 'research', 'code'],
  'google-gemini-web': ['text', 'research', 'code'],
  elicit: ['research', 'pdf'],
  kontiki: ['text', 'research'],
  peerpush: ['research'],
  'marker-pdf': ['pdf'],
  docling: ['pdf'],

  // Image Generation & Design
  'google-whisk-imagefx': ['image'],
  'microsoft-designer': ['image'],
  'ideogram-free': ['image'],
  'automatic1111-forge': ['image'],

  // Video Generation (ComfyUI handles both image + video locally)
  'kling-ai-free': ['video'],
  'hailuo-ai-free': ['video'],
  comfyui: ['image', 'video'],

  // Dedicated AI Upscaling
  upscayl: ['upscale'],

  // Audio, Music, Voice & Transcription
  'audacity-openvino': ['audio'],
  riffusion: ['audio'],
  'suno-free': ['audio'],
  'udio-free': ['audio'],
  'elevenlabs-free': ['audio'],
  'faster-whisper': ['audio'],
  'kokoro-piper-tts': ['audio'],
};

export function getToolCapabilities(model: RadarModel): ToolCapability[] {
  const mapped = TOOL_CAPABILITIES[model.id];
  if (mapped && mapped.length > 0) return mapped;

  // Safe category fallback for any future tool entry
  switch (model.category) {
    case 'Music & Audio':
      return ['audio'];
    case 'Image & Video':
      return ['image'];
    case 'Coding & Agents':
      return ['code'];
    case 'Chat & Research':
      return ['text', 'research'];
    default:
      return ['code', 'text'];
  }
}

export function modelHasAnyCapability(
  model: RadarModel,
  caps: ToolCapability[]
): boolean {
  const toolCaps = getToolCapabilities(model);
  return caps.some((cap) => toolCaps.includes(cap));
}

/**
 * Infers the exact required tool capabilities from a step role label
 * so incompatible tools can NEVER be shuffled or swapped into a step.
 */
export function getStepRequiredCapabilities(
  role: string,
  fallbackModel?: RadarModel
): ToolCapability[] {
  const r = role.toLowerCase();

  // Highest specificity first: dedicated upscaling
  if (
    /(upscal|4k|super[\s-]?res|sharpen.*frame|crisp png|high[\s-]?res export)/.test(
      r
    )
  ) {
    return ['upscale'];
  }

  // Audio, music, voiceover, transcription, podcast mastering
  if (
    /(audio|music|track|beat|song|chiptune|soundtrack|score|podcast|voice|narrat|speech|hear|speak|transcrib|denoise|master|mix|sfx|sound)/.test(
      r
    )
  ) {
    return ['audio'];
  }

  // Video / motion animation (strictly video first, image fallback)
  if (/(animate|video|motion|teaser|reel|clip|loop|cinema)/.test(r)) {
    return ['video', 'image'];
  }

  // Image, logo, art, thumbnail, cover, mockup, storyboard
  if (
    /(image|art|logo|cover|thumbnail|storyboard|render|mockup|graphic|visual|illustrat|sprite|poster|photo|design)/.test(
      r
    )
  ) {
    return ['image', 'video'];
  }

  // PDF / document parsing & grounded extraction
  if (/(pdf|doc|paper|lore|extract.*script|parse)/.test(r)) {
    return ['pdf', 'research', 'text'];
  }

  // Research / validation / fact-checking
  if (/(research|validate|physics|topic|cite|fact|study|source)/.test(r)) {
    return ['research', 'text'];
  }

  // Code, apps, games, APIs, automation, workflows
  if (
    /(code|app|game|simulat|automat|workflow|build|api|serverless|connect|engine|develop|repo|deploy|script)/.test(
      r
    )
  ) {
    return ['code'];
  }

  // Writing / drafting / planning
  if (/(write|draft|screenplay|chapter|plan|outline|summarize|chat|think|polish)/.test(r)) {
    return ['text', 'research'];
  }

  if (fallbackModel) {
    return getToolCapabilities(fallbackModel);
  }
  return ['text', 'research'];
}

/**
 * Returns strictly compatible tool alternatives for a given step role,
 * ordered so the primary capability matches first (e.g. `video` before `image`
 * for animation steps, `upscale` ONLY for upscaling steps).
 */
export function getCompatibleSwapPool(
  role: string,
  currentModel: RadarModel,
  allModels: RadarModel[],
  otherStepIds: Set<string>
): RadarModel[] {
  const requiredCaps = getStepRequiredCapabilities(role, currentModel);
  const primaryCap = requiredCaps[0];

  const isStrictAudioRole =
    primaryCap === 'audio' &&
    !/(pdf|overview|script|notes)/.test(role.toLowerCase());
  const isStrictVisualRole = primaryCap === 'image' || primaryCap === 'video';
  const isStrictUpscaleRole = primaryCap === 'upscale';

  const filtered = allModels.filter((m) => {
    if (otherStepIds.has(m.id)) return false;
    if (isStrictAudioRole && m.category !== 'Music & Audio') return false;
    if (isStrictVisualRole && (m.category !== 'Image & Video' || m.id === 'upscayl')) {
      return false;
    }
    if (isStrictUpscaleRole && m.id !== 'upscayl') return false;
    return modelHasAnyCapability(m, requiredCaps);
  });

  // Sort primary-capability matches ahead of secondary matches
  return filtered.sort((a, b) => {
    const aPrimary = getToolCapabilities(a)[0] === primaryCap ? 0 : 1;
    const bPrimary = getToolCapabilities(b)[0] === primaryCap ? 0 : 1;
    if (aPrimary !== bPrimary) return aPrimary - bPrimary;
    return 0;
  });
}

/**
 * Picks the best compatible tool matching a required capability list for
 * dynamic loadout generation, avoiding duplicate IDs.
 */
export function pickToolForCapabilities(
  caps: ToolCapability[],
  allModels: RadarModel[],
  usedIds: Set<string>,
  preferredOrder: string[] = []
): RadarModel | null {
  const primaryCap = caps[0];
  const candidates = allModels.filter((m) => {
    if (usedIds.has(m.id)) return false;
    if (primaryCap === 'audio' && m.category !== 'Music & Audio') return false;
    if ((primaryCap === 'image' || primaryCap === 'video') && (m.category !== 'Image & Video' || m.id === 'upscayl')) {
      return false;
    }
    if (primaryCap === 'upscale' && m.id !== 'upscayl') return false;
    return modelHasAnyCapability(m, caps);
  });
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const ai = preferredOrder.indexOf(a.id);
    const bi = preferredOrder.indexOf(b.id);
    if (ai !== -1 || bi !== -1) {
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    }
    const aPrimary = getToolCapabilities(a)[0] === primaryCap ? 0 : 1;
    const bPrimary = getToolCapabilities(b)[0] === primaryCap ? 0 : 1;
    return aPrimary - bPrimary;
  });

  return candidates[0];
}
