import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { ZERO_COST_RECIPES } from '../data/recipes';

interface RecipesGridProps {
  onCopyPrompt: (text: string, label?: string) => Promise<void> | void;
  onLaunchRecipeStep?: () => void;
}

export function RecipesGrid({
  onCopyPrompt,
  onLaunchRecipeStep,
}: RecipesGridProps) {
  const [copiedStepKey, setCopiedStepKey] = useState<string | null>(null);

  const handleCopy = async (key: string, prompt: string, toolName: string) => {
    await onCopyPrompt(prompt, `Copied ${toolName} prompt.`);
    setCopiedStepKey(key);
    window.setTimeout(() => setCopiedStepKey(null), 1800);
  };

  return (
    <div className="divide-y divide-white/[0.06]">
      {ZERO_COST_RECIPES.map((recipe, recipeIdx) => {
        const indexNum = String(recipeIdx + 1).padStart(2, '0');

        return (
          <article key={recipe.id} className="py-8 first:pt-4 last:pb-2">
            {/* Recipe Header — Swiss-Grid Typographic Line */}
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-xs tabular-nums text-[#10B981]">
                  {indexNum}
                </span>
                <h3 className="font-display text-xl font-bold tracking-tight text-white">
                  {recipe.title}
                </h3>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#10B981]">
                  {recipe.badge}
                </span>
              </div>

              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]/70">
                01 → 02 → 03 PIPELINE
              </span>
            </div>

            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#9CA3AF] sm:pl-7">
              {recipe.summary}
            </p>

            {/* Hairline 3-Step Pipeline */}
            <div className="mt-6 grid grid-cols-1 divide-y divide-white/[0.06] border-t border-white/[0.06] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {recipe.steps.map((step) => {
                const stepKey = `${recipe.id}-${step.stepNumber}`;
                const isCopied = copiedStepKey === stepKey;
                const stepLabel = `0${step.stepNumber}`;

                return (
                  <div
                    key={stepKey}
                    className="flex flex-col justify-between py-5 lg:px-5 lg:first:pl-0 lg:last:pr-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                        <span className="font-semibold text-[#10B981]">
                          {stepLabel} · {step.role}
                        </span>
                        <span className="text-[#9CA3AF]/75">
                          {step.freeNote}
                        </span>
                      </div>

                      <h4 className="mt-2 font-display text-base font-semibold tracking-tight text-white">
                        {step.toolName}
                      </h4>

                      <p className="mt-3 rounded-xl border border-white/[0.06] bg-[#06080B] p-3.5 font-mono text-xs leading-relaxed text-white/90 whitespace-pre-wrap break-words">
                        {step.prompt}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(stepKey, step.prompt, step.toolName)
                        }
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded whitespace-nowrap"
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
                              className="h-3.5 w-3.5"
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
                        onClick={() => onLaunchRecipeStep?.()}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#10B981] transition-opacity hover:opacity-85 whitespace-nowrap"
                      >
                        <span>Launch</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}
