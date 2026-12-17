import {
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ComplianceDocId, ComplianceModal } from './components/ComplianceModal';
import { Footer } from './components/Footer';
import { PaywallBanner } from './components/PaywallBanner';
import { RecipesGrid } from './components/RecipesGrid';
import { SponsorSlot } from './components/SponsorSlot';
import { ToolCard } from './components/ToolCard';
import { TopNav } from './components/TopNav';
import rawModelsData from './data/models.json';
import { FilterCategory, RadarDataset, RadarModel } from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  buildTailoredPrompt,
  routeModels,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

const CATEGORIES: FilterCategory[] = [
  'All (Trending)',
  '⚡ $0 Recipes',
  'Coding & Agents',
  'Open Source & Dev',
  'Chat & Research',
  'Image & Video',
  'Music & Audio',
];

const ROUTER_GOALS = [
  'Write Code',
  'Open Source Tools',
  'Generate Images',
  'Make Music',
];

const ROTATING_EXAMPLES = [
  'Build a full-stack web app with $0 subscription...',
  'Analyze a 100-page PDF with zero limits...',
  'Generate studio vocals with no credit card...',
];

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] =
    useState<FilterCategory>('All (Trending)');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);

  const [editablePrompt, setEditablePrompt] = useState('');
  const [justShared, setJustShared] = useState(false);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeComplianceDoc, setActiveComplianceDoc] =
    useState<ComplianceDocId | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message = 'Copied. Ready to paste.') => {
    setToastText(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2600);
  };

  // Cycle rotating example prompts every 3.5s when search input is empty
  useEffect(() => {
    if (query.trim() !== '') return;
    const interval = window.setInterval(() => {
      setExampleIndex((prev) => (prev + 1) % ROTATING_EXAMPLES.length);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [query]);

  // Invisible power-user keyboard shortcuts:
  // `/` focuses search, `Esc` clears search, `1`–`7` switch category tabs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
        return;
      }

      if (e.key === 'Escape' && !activeComplianceDoc) {
        setQuery('');
        if (isTyping) {
          (document.activeElement as HTMLElement)?.blur();
        }
        return;
      }

      if (!isTyping && ['1', '2', '3', '4', '5', '6', '7'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (CATEGORIES[idx]) {
          e.preventDefault();
          setActiveCategory(CATEGORIES[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeComplianceDoc]);

  const rankedResults = useMemo(() => {
    return routeModels(dataset.models, query);
  }, [query]);

  const filteredResults = useMemo(() => {
    return rankedResults.filter(({ model }) => {
      if (noSignupOnly && !model.noSignup) return false;
      if (
        activeCategory === 'All (Trending)' ||
        activeCategory === '⚡ $0 Recipes'
      ) {
        return true;
      }
      return model.category === activeCategory;
    });
  }, [rankedResults, activeCategory, noSignupOnly]);

  const topMatch = useMemo(() => {
    if (!query.trim() || filteredResults.length === 0) return null;
    return filteredResults[0].model;
  }, [query, filteredResults]);

  // Keep editable prompt synchronized & auto-tailored to active best match + user query
  useEffect(() => {
    if (!topMatch) {
      setEditablePrompt('');
      return;
    }
    setEditablePrompt(buildTailoredPrompt(topMatch, query));
  }, [topMatch, query]);

  const freeAndOpenResults = useMemo(() => {
    return filteredResults.filter(({ model }) => model.status === 'green');
  }, [filteredResults]);

  const cappedTierResults = useMemo(() => {
    return filteredResults.filter(({ model }) => model.status === 'yellow');
  }, [filteredResults]);

  const spotlightTool = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === 'freebuff') || dataset.models[0]
    );
  }, []);

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleRunExample = () => {
    const cleanExample = ROTATING_EXAMPLES[exampleIndex]
      .replace(/\.\.\.$/, '')
      .trim();
    if (activeCategory === '⚡ $0 Recipes') {
      setActiveCategory('All (Trending)');
    }
    setNoSignupOnly(false);
    setQuery(cleanExample);
  };

  const handleRouterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      handleRunExample();
      return;
    }
    if (!topMatch) return;
    await copyToClipboard(editablePrompt || topMatch.starterPrompt);
    setCopiedPromptId(topMatch.id);
    showToast(`Prompt copied — ready for ${topMatch.name}.`);
    window.setTimeout(() => setCopiedPromptId(null), 1800);
  };

  const handleCopyAndLaunch = (model: RadarModel) => {
    const textToCopy = editablePrompt.trim() || model.starterPrompt;
    void copyToClipboard(textToCopy);
    setCopiedPromptId(model.id);
    showToast(`Prompt copied — launching ${model.name}...`);
    window.setTimeout(() => setCopiedPromptId(null), 1800);
  };

  const handleShareRadar = async () => {
    const summary = buildRadarSummary(
      dataset.brandName,
      dataset.tagline,
      dataset.lastChecked,
      dataset.models,
      activeCategory
    );
    await copyToClipboard(summary);
    setJustShared(true);
    showToast('Copied. Ready to paste.');
    window.setTimeout(() => setJustShared(false), 1800);
  };

  const handleShareCard = async (model: RadarModel) => {
    await copyToClipboard(
      buildModelStatusSummary(model, dataset.brandName, dataset.tagline)
    );
    showToast('Copied. Ready to paste.');
  };

  const isRecipesView = activeCategory === '⚡ $0 Recipes';
  const showSplitSections = activeCategory === 'All (Trending)';

  return (
    <div id="top" className="min-h-screen bg-[#0B0D11] text-white">
      {/* Subtle single-line Paywall Alert ticker */}
      <PaywallBanner
        alerts={dataset.paywallAlerts}
        activeIndex={alertIndex}
        onNext={() =>
          setAlertIndex((prev) => (prev + 1) % dataset.paywallAlerts.length)
        }
        onSelectTarget={(toolName) => {
          setActiveCategory('All (Trending)');
          setNoSignupOnly(false);
          setQuery(toolName);
          inputRef.current?.focus();
        }}
      />

      {/* Clean brand header with Verified Today heartbeat */}
      <TopNav
        brandName={dataset.brandName}
        justShared={justShared}
        onShareStatus={handleShareRadar}
      />

      <main className="mx-auto max-w-[1120px] px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        {/* Top Section: Headline + Self-Demonstrating Magic Router */}
        <section
          id="router"
          className="relative mx-auto max-w-2xl text-center"
        >
          {/* Ultra-subtle radial emerald spotlight behind the Magic Router */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/2 h-72 w-[min(100%,44rem)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_50%_40%,rgba(16,185,129,0.12),rgba(16,185,129,0.03)_45%,transparent_72%)] blur-2xl"
          />

          <div className="relative z-10">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-5xl sm:leading-[1.1]">
              Stop hitting fake &lsquo;free&rsquo; paywalls. Find what&rsquo;s actually free in AI today.
            </h1>
            <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
              {dataset.tagline}
            </p>

            <form onSubmit={handleRouterSubmit} className="mt-7">
              <label htmlFor="magic-router-input" className="sr-only">
                What do you want to make?
              </label>
              <div className="overflow-hidden rounded-xl border border-[#1F2937] bg-[#0E1218]/90 shadow-[0_0_40px_-16px_rgba(16,185,129,0.22)] backdrop-blur-md transition-colors duration-150 focus-within:border-[#10B981]/70 focus-within:bg-[#10151D]">
                <div className="flex items-center">
                  <Search
                    className="pointer-events-none ml-4 h-4 w-4 shrink-0 text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    id="magic-router-input"
                    type="text"
                    value={query}
                    onChange={(e) => {
                      if (activeCategory === '⚡ $0 Recipes') {
                        setActiveCategory('All (Trending)');
                      }
                      setQuery(e.target.value);
                    }}
                    placeholder={ROTATING_EXAMPLES[exampleIndex]}
                    className="min-h-[52px] w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/65 focus:outline-none"
                  />
                  <div className="mr-2 flex shrink-0 items-center gap-1.5">
                    {!query.trim() ? (
                      <button
                        type="button"
                        onClick={handleRunExample}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981] transition-colors hover:bg-[#10B981]/20 whitespace-nowrap shrink-0"
                      >
                        <span>Run Example →</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear search"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-white/[0.08] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="submit"
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                    >
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Route</span>
                    </button>
                  </div>
                </div>

                {/* 1-Tap Goal Chips inside bottom of Magic Router container */}
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1F2937] bg-white/[0.015] px-3.5 py-2.5">
                  {ROUTER_GOALS.map((goal) => {
                    const isActive =
                      query.trim().toLowerCase() === goal.toLowerCase();
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => {
                          setActiveCategory('All (Trending)');
                          setQuery(isActive ? '' : goal);
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                          isActive
                            ? 'bg-[#10B981] text-[#0B0D11] font-semibold'
                            : 'border border-[#1F2937] bg-[#0B0D11]/70 text-[#9CA3AF] hover:border-[#374151] hover:text-white'
                        }`}
                      >
                        {goal}
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>

            {/* Elevated One-Tap "Edit, Copy & Launch" Best Free Match Card */}
            {topMatch && (
              <div className="mt-4 rounded-xl border border-[#10B981]/45 bg-[#0E1519] p-4 text-left shadow-[0_12px_36px_-18px_rgba(16,185,129,0.3)] sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        topMatch.status === 'green'
                          ? 'text-[#10B981]'
                          : 'text-amber-400'
                      }`}
                    >
                      {topMatch.status === 'green'
                        ? '#1 100% Free Match'
                        : '#1 Free Tier Match'}{' '}
                      · {topMatch.freeReality}
                    </span>
                    <h2 className="mt-1 font-display text-lg font-semibold tracking-tight text-white">
                      {topMatch.name}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
                      {topMatch.purpose}
                    </p>
                  </div>
                </div>

                {/* Inline-editable tailored starter prompt */}
                <div className="mt-3.5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="best-match-prompt"
                      className="font-mono text-[11px] font-medium text-[#9CA3AF]"
                    >
                      Tailored Starter Prompt (editable)
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(
                          editablePrompt || topMatch.starterPrompt
                        );
                        setCopiedPromptId(topMatch.id);
                        showToast('Prompt copied. Ready to paste.');
                        window.setTimeout(() => setCopiedPromptId(null), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      {copiedPromptId === topMatch.id ? (
                        <>
                          <Check
                            className="h-3 w-3 text-[#10B981]"
                            aria-hidden="true"
                          />
                          <span className="text-[#10B981]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy Only</span>
                        </>
                      )}
                    </button>
                  </div>

                  <textarea
                    id="best-match-prompt"
                    rows={3}
                    value={editablePrompt}
                    onChange={(e) => setEditablePrompt(e.target.value)}
                    className="w-full resize-y rounded-lg border border-[#1F2937] bg-[#07090D] p-3 font-mono text-xs leading-relaxed text-white/95 focus:border-[#10B981]/60 focus:outline-none"
                  />
                </div>

                {/* Signature Emerald 1-Click Copy + Launch Primary Action */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#9CA3AF]">
                    1 click copies your edited prompt and opens {topMatch.name}.
                  </span>

                  <a
                    href={topMatch.affiliateUrl || topMatch.url}
                    target="_blank"
                    rel={
                      topMatch.affiliateUrl
                        ? 'noopener noreferrer sponsored'
                        : 'noopener noreferrer'
                    }
                    onClick={() => handleCopyAndLaunch(topMatch)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
                  >
                    <span>Copy Prompt &amp; Open {topMatch.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Seamless Radar Spotlight / Sponsor Slot */}
        <SponsorSlot spotlightTool={spotlightTool} />

        {/* Category Filter Tabs + No Sign-Up Toggle & Clean S-Pen Card Grid */}
        <section id="directory" className="mt-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div
              role="tablist"
              aria-label="Filter verified free tools"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={`inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-[#0B0D11] font-semibold'
                        : 'border border-[#1F2937] bg-white/[0.025] text-[#9CA3AF] hover:border-[#374151] hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-pressed={noSignupOnly}
              onClick={() => {
                const next = !noSignupOnly;
                setNoSignupOnly(next);
                if (next && activeCategory === '⚡ $0 Recipes') {
                  setActiveCategory('All (Trending)');
                }
              }}
              className={`inline-flex min-h-[40px] items-center rounded-full border px-4 py-2 text-xs sm:text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap shrink-0 ${
                noSignupOnly
                  ? 'border-[#10B981]/60 bg-[#10B981]/15 text-[#10B981] font-semibold'
                  : 'border-[#1F2937] bg-white/[0.025] text-[#9CA3AF] hover:border-[#374151] hover:text-white'
              }`}
            >
              ⚡ No Sign-Up
            </button>
          </div>

          {isRecipesView ? (
            <RecipesGrid onCopyPrompt={handleCopyText} />
          ) : filteredResults.length > 0 ? (
            showSplitSections ? (
              <div className="mt-8 space-y-10">
                {freeAndOpenResults.length > 0 && (
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full bg-[#10B981]"
                          aria-hidden="true"
                        />
                        <h2 className="font-display text-sm font-semibold tracking-tight text-white sm:text-base">
                          100% Free &amp; Open Source
                        </h2>
                      </div>
                      <span className="font-mono text-xs text-[#10B981]">
                        {freeAndOpenResults.length} verified
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {freeAndOpenResults.map(({ model }, index) => (
                        <ToolCard
                          key={model.id}
                          model={model}
                          accentEmeraldBorder
                          isTopMatch={Boolean(query.trim()) && index === 0}
                          onCopyText={handleCopyText}
                          onShareCard={handleShareCard}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {freeAndOpenResults.length > 0 &&
                  cappedTierResults.length > 0 && (
                    <div className="border-t border-[#1F2937]" />
                  )}

                {cappedTierResults.length > 0 && (
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full bg-amber-400"
                          aria-hidden="true"
                        />
                        <h2 className="font-display text-sm font-semibold tracking-tight text-[#9CA3AF] sm:text-base">
                          Capped Free Tiers (Daily / Monthly Limits)
                        </h2>
                      </div>
                      <span className="font-mono text-xs text-amber-400/90">
                        {cappedTierResults.length} capped
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {cappedTierResults.map(({ model }, index) => (
                        <ToolCard
                          key={model.id}
                          model={model}
                          isTopMatch={
                            Boolean(query.trim()) &&
                            freeAndOpenResults.length === 0 &&
                            index === 0
                          }
                          onCopyText={handleCopyText}
                          onShareCard={handleShareCard}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredResults.map(({ model }, index) => (
                  <ToolCard
                    key={model.id}
                    model={model}
                    accentEmeraldBorder={model.status === 'green'}
                    isTopMatch={Boolean(query.trim()) && index === 0}
                    onCopyText={handleCopyText}
                    onShareCard={handleShareCard}
                  />
                ))}
              </div>
            )
          ) : (
            <div className="mt-10 rounded-xl border border-[#1F2937] bg-white/[0.02] px-6 py-12 text-center">
              <p className="text-sm text-[#9CA3AF]">
                No verified free tools matched
                {query.trim() ? ` “${query}”` : ''} in {activeCategory}
                {noSignupOnly ? ' with No Sign-Up Required' : ''}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setNoSignupOnly(false);
                  setActiveCategory('All (Trending)');
                }}
                className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-white/90"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show All Tools</span>
              </button>
            </div>
          )}
        </section>
      </main>

      <Footer
        lastChecked={dataset.lastChecked}
        onOpenDoc={(doc) => setActiveComplianceDoc(doc)}
      />

      {/* Interactive Compliance Modal */}
      <ComplianceModal
        activeDoc={activeComplianceDoc}
        lastChecked={dataset.lastChecked}
        onSelectDoc={(doc) => setActiveComplianceDoc(doc)}
        onClose={() => setActiveComplianceDoc(null)}
        onCopyTemplate={async (text) => {
          const ok = await copyToClipboard(text);
          showToast('Copied. Ready to paste.');
          return ok;
        }}
      />

      {/* Sleek Bottom-Right Toast Notification */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-lg border border-[#1F2937] bg-[#12161E] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
