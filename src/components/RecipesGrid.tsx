import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { ZERO_COST_RECIPES } from '../data/recipes';

interface RecipesGridProps {
  onCopyPrompt: (text: string, label?: string) => Promise<void> | void;
}

export function RecipesGrid({ onCopyPrompt }: RecipesGridProps) {
  const [copiedStepKey, setCopiedStepKey] = useState<string | null>(null);

  const handleCopy = async (key: string, prompt: string, toolName: string) => {
    await onCopyPrompt(prompt, `Copied ${toolName} step prompt.`);
    setCopiedStepKey(key);
    window.setTimeout(() => setCopiedStepKey(null), 1800);
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-white">
            End-to-End $0 AI Workflows
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Connected 3-step toolchains verified to ship real output without subscriptions.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#10B981]">
          {ZERO_COST_RECIPES.length} Verified Pipelines
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {ZERO_COST_RECIPES.map((recipe) => (
          <article
            key={recipe.id}
            className="rounded-xl border border-[#1F2937] bg-white/[0.025] p-5 backdrop-blur-md transition-colors duration-150 hover:border-[#374151]"
          >
            {/* Recipe Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-white">
                    {recipe.title}
                  </h3>
                  <span className="inline-flex items-center rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#10B981]">
                    {recipe.badge}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                  {recipe.summary}
                </p>
              </div>
            </div>

            {/* Connected 3-Step Visual Pipeline */}
            <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
              {recipe.steps.map((step, idx) => {
                const stepKey = `${recipe.id}-${step.stepNumber}`;
                const isCopied = copiedStepKey === stepKey;
                const hasNext = idx < recipe.steps.length - 1;

                return (
                  <div key={stepKey} className="relative flex items-stretch">
                    <div className="flex w-full flex-col justify-between rounded-xl border border-[#1F2937] bg-[#07090D] p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#10B981]">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981]/15 text-[10px] text-[#10B981]">
                              {step.stepNumber}
                            </span>
                            <span>{step.role}</span>
                          </span>
                          <span className="font-mono text-[10px] text-[#9CA3AF]">
                            {step.freeNote}
                          </span>
                        </div>

                        <h4 className="mt-2 font-display text-base font-semibold text-white">
                          {step.toolName}
                        </h4>

                        <p className="mt-2 rounded-lg border border-[#1F2937]/80 bg-[#0B0D11] p-2.5 font-mono text-[11px] leading-relaxed text-white/85">
                          {step.prompt}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(stepKey, step.prompt, step.toolName)
                          }
                          className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1F2937] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#374151] hover:bg-white/[0.07] whitespace-nowrap"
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
                          className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-white/90 whitespace-nowrap"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    {hasNext && (
                      <div
                        className="hidden items-center justify-center pl-2 lg:flex"
                        aria-hidden="true"
                      >
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#10B981]/60" />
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
