import { RadarModel } from '../types/radar';
import { supportsPromptDeepLink } from './promptLinks';
import { getToolSlug, getVerifiedLabel } from './seo';
import { getLimitNote } from './toolTrust';

export function buildAgentStackJson(params: {
  label: string;
  summary: string;
  starterPrompt: string;
  models: RadarModel[];
  lastChecked: string;
}): string {
  const payload = {
    schema: 'freeainexus.agent-stack.v1',
    name: params.label,
    summary: params.summary,
    cost: '$0',
    auditedAt: params.lastChecked,
    systemPrompt: params.starterPrompt,
    tools: params.models.map((model, index) => ({
      step: index + 1,
      id: model.id,
      name: model.name,
      category: model.category,
      url: model.url,
      detailUrl: `https://freeainexus.com/tool/${getToolSlug(model)}`,
      freeTier: model.freeReality,
      limitNote: getLimitNote(model),
      noSignup: Boolean(model.noSignup),
      runsLocally: Boolean(model.runsLocally),
      supportsPromptDeepLink: supportsPromptDeepLink(model),
      verified: getVerifiedLabel(model),
    })),
  };

  return JSON.stringify(payload, null, 2);
}

export function buildLlmsTxt(
  models: RadarModel[],
  lastChecked: string
): string {
  const header = [
    '# FreeAI Nexus — Verified $0 AI Tools Directory',
    '',
    `> Live directory of ${models.length} verified 100% free AI tools, coding agents, and open-source models. Last audited ${lastChecked}. Zero fake trials, zero credit cards required.`,
    '',
    '## Key Endpoints',
    '- Home & Loadout Builder: https://freeainexus.com/',
    '- Guides Hub: https://freeainexus.com/guides',
    '- About & Audit Policy: https://freeainexus.com/about',
    '- Machine-readable Index: https://freeainexus.com/llms.txt',
    '',
    `## Audited $0 Tools (${models.length})`,
    '',
  ];

  const lines = models.map((model) => {
    const flags = [
      model.noSignup ? 'no-signup' : null,
      model.runsLocally ? 'local' : null,
      supportsPromptDeepLink(model) ? 'prompt-deeplink' : null,
    ]
      .filter(Boolean)
      .join(', ');

    const meta = [model.category, getLimitNote(model), flags]
      .filter(Boolean)
      .join(' | ');

    return `- [${model.name}](${model.url}): ${model.purpose} (${meta}) — Review: https://freeainexus.com/tool/${getToolSlug(model)}`;
  });

  return [...header, ...lines, ''].join('\n');
}
