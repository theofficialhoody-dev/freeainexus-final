import { RadarModel } from '../types/radar';

const DEEP_LINK_BUILDERS: Record<string, (encodedPrompt: string) => string> = {
  'perplexity-free': (q) => `https://www.perplexity.ai/?q=${q}`,
  'duck-ai': (q) => `https://duck.ai/?q=${q}`,
  'chatgpt-free': (q) => `https://chatgpt.com/?q=${q}`,
  'claude-free': (q) => `https://claude.ai/new?q=${q}`,
};

export function supportsPromptDeepLink(model: RadarModel): boolean {
  return Boolean(DEEP_LINK_BUILDERS[model.id]);
}

export function buildPromptLaunchUrl(
  model: RadarModel,
  prompt: string
): { url: string; prefilled: boolean } {
  const cleanPrompt = prompt.trim();
  const builder = DEEP_LINK_BUILDERS[model.id];
  if (builder && cleanPrompt) {
    return {
      url: builder(encodeURIComponent(cleanPrompt)),
      prefilled: true,
    };
  }
  return {
    url: model.affiliateUrl || model.url,
    prefilled: false,
  };
}
