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
import { SponsorSlot } from './components/SponsorSlot';
import { ToolCard } from './components/ToolCard';
import { TopNav } from './components/TopNav';
import rawModelsData from './data/models.json';
import { FilterCategory, RadarDataset, RadarModel } from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  routeModels,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

const CATEGORIES: FilterCategory[] = [
  'All (Trending)',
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
  const [alertIndex, setAlertIndex] = useState(0);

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
    }, 2400);
  };

  // Invisible power-user keyboard shortcuts:
  // `/` focuses search, `Esc` clears search, `1`–`5` switch category tabs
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

      if (!isTyping && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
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
    return rankedResults.filter(({ model }) =>
      activeCategory === 'All (Trending)'
        ? true
        : model.category === activeCategory
    );
  }, [rankedResults, activeCategory]);

  const topMatch = useMemo(() => {
    if (!query.trim() || filteredResults.length === 0) return null;
    return filteredResults[0].model;
  }, [query, filteredResults]);

  const spotlightTool = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === 'freebuff') || dataset.models[0]
    );
  }, []);

  const handleCopyText = async (text: string) => {
    await copyToClipboard(text);
    showToast('Copied. Ready to paste.');
  };

  const handleRouterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!topMatch) return;
    await copyToClipboard(topMatch.starterPrompt);
    setCopiedPromptId(topMatch.id);
    showToast('Copied. Ready to paste.');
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
        {/* Top Section: Headline + Magic Router with 1-Tap Goal Chips */}
        <section id="router" className="mx-auto max-w-2xl text-center">
          <h1
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.1]"
            style={{ textWrap: 'balance' }}
          >
            Stop hitting fake &lsquo;free&rsquo; paywalls. Find what&rsquo;s actually free in AI today.
          </h1>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
            {dataset.tagline}
          </p>

          <form onSubmit={handleRouterSubmit} className="mt-7">
            <label htmlFor="magic-router-input" className="sr-only">
              What do you want to make?
            </label>
            <div className="overflow-hidden rounded-xl border border-[#1F2937] bg-white/[0.03] backdrop-blur-md transition-colors duration-150 focus-within:border-[#10B981]/70 focus-within:bg-white/[0.05]">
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
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What do you want to make? e.g., build an app, generate a logo, make a beat..."
                  className="min-h-[50px] w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/60 focus:outline-none"
                />
                <div className="mr-2 flex shrink-0 items-center gap-1.5">
                  {query && (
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
                    disabled={!topMatch}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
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

          {/* #1 Free Match Highlight when searching */}
          {topMatch && (
            <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#10B981]/40 bg-[#10B981]/[0.07] px-4 py-3 text-left sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span
                  className={`font-mono text-[11px] font-medium ${
                    topMatch.status === 'green' ? 'text-[#10B981]' : 'text-amber-400'
                  }`}
                >
                  {topMatch.status === 'green'
                    ? '#1 100% Free Match'
                    : '#1 Free Tier Match'}{' '}
                  · {topMatch.freeReality}
                </span>
                <p className="mt-0.5 text-sm font-medium text-white truncate">
                  {topMatch.name}{' '}
                  <span className="font-normal text-[#9CA3AF]">
                    — {topMatch.purpose}
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={topMatch.affiliateUrl || topMatch.url}
                  target="_blank"
                  rel={
                    topMatch.affiliateUrl
                      ? 'noopener noreferrer sponsored'
                      : 'noopener noreferrer'
                  }
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0D11] transition-colors hover:bg-white/90 whitespace-nowrap shrink-0"
                >
                  <span>Use Free</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(topMatch.starterPrompt);
                    setCopiedPromptId(topMatch.id);
                    showToast('Copied. Ready to paste.');
                    window.setTimeout(() => setCopiedPromptId(null), 1800);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0B0D11]/70 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#374151] whitespace-nowrap shrink-0"
                >
                  {copiedPromptId === topMatch.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                      <span className="text-[#10B981]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                      <span>Copy Prompt</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Seamless Radar Spotlight / Sponsor Slot */}
        <SponsorSlot spotlightTool={spotlightTool} />

        {/* Category Filter Tabs & Clean S-Pen Card Grid */}
        <section id="directory" className="mt-10">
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

          {filteredResults.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredResults.map(({ model }, index) => (
                <ToolCard
                  key={model.id}
                  model={model}
                  isTopMatch={Boolean(query.trim()) && index === 0}
                  onCopyText={handleCopyText}
                  onShareCard={handleShareCard}
                />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-xl border border-[#1F2937] bg-white/[0.02] px-6 py-12 text-center">
              <p className="text-sm text-[#9CA3AF]">
                No verified free tools matched &ldquo;{query}&rdquo; in {activeCategory}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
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
