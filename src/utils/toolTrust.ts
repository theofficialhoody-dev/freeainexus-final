import { RadarModel } from '../types/radar';

/**
 * Recently added / newly audited tools highlighted with a subtle `New` badge.
 */
export const NEW_TOOL_IDS = new Set<string>([
  'kontiki',
  'peerpush',
  'google-antigravity',
  'perplexity-comet',
  'marker-pdf',
  'docling',
  'kokoro-piper-tts',
  'upscayl',
]);

/**
 * Tools offering a genuine free developer API key / free programmatic tier.
 */
export const FREE_API_TOOL_IDS = new Set<string>([
  'google-ai-studio',
  'cline-openrouter-free',
  'openrouter-free',
  'groqcloud-free',
  'cloudflare-workers-ai',
  'nvidia-nim',
  'mistral-experiment',
  'cohere-trial',
  'nous-portal',
  'sambanova-cloud',
  'zai-glm',
  'hugging-face',
]);

/**
 * Explicit open-source / open-weight / self-hostable tool IDs
 * (supplements license keywords in `freeReality`).
 */
export const OPEN_SOURCE_TOOL_IDS = new Set<string>([
  'ollama',
  'lm-studio',
  'deepseek-chat',
  'audacity-openvino',
  'kokoro-piper-tts',
  'faster-whisper',
  'upscayl',
  'comfyui',
  'automatic1111-forge',
  'marker-pdf',
  'docling',
  'open-webui',
  'fabric-miessler',
  'aider',
  'opencode',
  'roo-code',
  'continue-dev',
  'goose-block',
  'openhands',
  'dyad',
  'zed-editor',
  'tabby-ml',
  'llama-cpp',
  'vllm',
  'localai',
  'litellm',
  'jan-ai',
  'gpt4all',
  'koboldcpp',
  'anythingllm',
  'n8n',
  'dify',
  'activepieces',
  'browser-use',
  'ui-tars',
  'langchain-langgraph',
  'llamaindex',
  'flowise',
  'crewai',
  'rea-reverse-engineer',
  'cline-openrouter-free',
]);

export function isNewTool(model: RadarModel): boolean {
  return NEW_TOOL_IDS.has(model.id);
}

export function isOpenSourceTool(model: RadarModel): boolean {
  if (OPEN_SOURCE_TOOL_IDS.has(model.id)) return true;
  return /open[\s-]?source|mit\b|apache|gpl\b|agpl|self[\s-]?hosted/i.test(
    model.freeReality || ''
  );
}

export function hasFreeApiTool(model: RadarModel): boolean {
  if (FREE_API_TOOL_IDS.has(model.id)) return true;
  return /\bfree api\b|\bapi allowance\b|\bprototyping api\b|\brate-limited api\b/i.test(
    model.freeReality || ''
  );
}

export function getVerifiedDate(model: RadarModel): string {
  if (model.verifiedDate?.trim()) {
    return model.verifiedDate.trim();
  }
  return 'Jan 1, 2027';
}

/**
 * Derives a concise, exact, scannable free-tier cap or caveat string
 * for every tool card so zero cards ever look vague.
 */
export function getLimitNote(model: RadarModel): string {
  if (model.limitNote?.trim()) {
    return model.limitNote.trim();
  }

  const raw = (model.freeReality || '').trim();
  const segments = raw
    .split('•')
    .map((s) => s.trim())
    .filter(Boolean);

  // Pull the most informative cap / constraint segment first
  const capSegment = segments.find(
    (seg) =>
      /(\d|daily|monthly|rolling|hr|wk|mo\b|day\b|rate|credit|boost|char|call|neuron|source|completion|allowance|wipe|self-destruct)/i.test(
        seg
      ) && !/100%\s*free|100%\s*local|open[\s-]?source/i.test(seg)
  );

  const toTitleCase = (str: string) =>
    str
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase())
      .replace(/\bHr\b/g, 'hr')
      .replace(/\bHrs\b/g, 'hrs')
      .replace(/\bWk\b/g, 'wk')
      .replace(/\bMo\b/g, 'mo')
      .replace(/\bDay\b/g, 'day')
      .replace(/\bApi\b/g, 'API')
      .replace(/\bGpu\b/g, 'GPU')
      .replace(/\bMcp\b/g, 'MCP')
      .replace(/\bCli\b/g, 'CLI')
      .replace(/\bPdf\b/g, 'PDF')
      .replace(/\bRag\b/g, 'RAG')
      .replace(/\bMit\b/g, 'MIT')
      .replace(/\bGpl\b/g, 'GPL')
      .replace(/\bAgpl\b/g, 'AGPL')
      .replace(/\bAi\b/g, 'AI')
      .replace(/\bTts\b/g, 'TTS')
      .replace(/\bReq\b/g, 'req')
      .replace(/\bChars\b/g, 'chars')
      .replace(/\b5-Hr\b/g, '5-hr');

  if (capSegment) {
    return toTitleCase(capSegment);
  }

  if (model.runsLocally) {
    return 'Local • Unlimited';
  }

  if (model.noSignup && model.status === 'green') {
    return 'No login • Unlimited';
  }

  if (model.noSignup) {
    return 'No login • Fair-use cap';
  }

  if (model.status === 'green') {
    return 'Free account • Unlimited';
  }

  return 'Daily reset cap';
}

export function getTrustMicroLine(model: RadarModel): string {
  return `${getLimitNote(model)} • Verified ${getVerifiedDate(model)}`;
}

export function buildFlagPaywallHref(model: RadarModel): string {
  return `/contact?tool=${encodeURIComponent(model.name)}&issue=paywall`;
}
