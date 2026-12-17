import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { ZERO_COST_RECIPES } from '../data/recipes';

interface RecipesGridProps {
  onCopyPrompt: (text: string, label?: string) => Promise<void> | void;
}

export function RecipesGrid({ onCopyPrompt }: RecipesGridProps) {
  const [copiedStepKey, setCopiedStepKey] = useState<string | null>(null);

  const handleCopy = async (key: string, prompt: string, toolName: string) => {
    await onCopyPrompt(prompt, `Copied ${toolName} prompt.`);
    setCopiedStepKey(key);
    window.setTimeout(() => setCopiedStepKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-2 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-white">
            ⚡ $0 Recipes — End-to-End Free Workflows
          </h2>
          <p className="mt-1 text-xs text-[#9CA3AF] sm:text-sm">
            Connected 3-step pipelines verified to ship real projects with zero subscriptions.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#10B981]">
          {ZERO_COST_RECIPES.length} Active Pipelines
        </span>
      </div>

      <div className="space-y-6">
        {ZERO_COST_RECIPES.map((recipe) => (
          <article
            key={recipe.id}
            className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-6 shadow-xl"
          >
            {/* Recipe Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-display text-xl font-bold tracking-tight text-white">
                    {recipe.title}
                  </h3>
                  <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#10B981]">
                    {recipe.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                  {recipe.summary}
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]/75">
                Step 01 → Step 02 → Step 03
              </span>
            </div>

            {/* Connected 3-Step Horizontal Flow */}
            <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-2">
              {recipe.steps.map((step, idx) => {
                const stepKey = `${recipe.id}-${step.stepNumber}`;
                const isCopied = copiedStepKey === stepKey;
                const hasNext = idx < recipe.steps.length - 1;
                const stepLabel = `Step 0${step.stepNumber}`;

                return (
                  <div
                    key={stepKey}
                    className="flex flex-1 flex-col items-stretch lg:flex-row"
                  >
                    <div className="flex w-full flex-1 flex-col justify-between rounded-xl border border-white/[0.08] bg-[#07090D] p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                          <span className="font-semibold text-[#10B981]">
                            {stepLabel} · {step.role}
                          </span>
                          <span className="text-[#9CA3AF]/80">
                            {step.freeNote}
                          </span>
                        </div>

                        <h4 className="mt-2 font-display text-base font-semibold tracking-tight text-white">
                          {step.toolName}
                        </h4>

                        <p className="mt-2.5 rounded-lg border border-white/[0.06] bg-[#0B0D11] p-3 font-mono text-[11px] leading-relaxed text-white/85">
                          {step.prompt}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(stepKey, step.prompt, step.toolName)
                          }
                          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/[0.18] hover:bg-white/[0.07] whitespace-nowrap"
                        >
                          {isCopied ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-[#10B981]"
                                aria-hidden="true"
                              />
                              <span className="text-[#10B981]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy
                                className="h-3.5 w-3.5 text-[#9CA3AF]"
                                aria-hidden="true"
                              />
                              <span>Copy Prompt</span>
                            </>
                          )}
                        </button>

                        <a
                          href={step.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 whitespace-nowrap"
                        >
                          <span>Launch</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    {hasNext && (
                      <div
                        className="hidden items-center justify-center px-1 lg:flex"
                        aria-hidden="true"
                      >
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#10B981]/65" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
