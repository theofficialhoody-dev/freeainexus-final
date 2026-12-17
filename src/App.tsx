import { Check, RotateCcw, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ComplianceDocId, ComplianceModal } from './components/ComplianceModal';
import { ExecutionConsole } from './components/ExecutionConsole';
import { Footer } from './components/Footer';
import { PaywallBanner } from './components/PaywallBanner';
import { RecipesGrid } from './components/RecipesGrid';
import { SponsorSlot } from './components/SponsorSlot';
import { TopNav } from './components/TopNav';
import rawModelsData from './data/models.json';
import {
  DomainTriggerId,
  PromptContextChip,
  RadarDataset,
  RadarModel,
  ToolCategory,
} from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  routeModels,
  synthesizePrompt,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

const DOMAIN_TRIGGERS: {
  id: DomainTriggerId;
  label: string;
  category: ToolCategory | null;
}[] = [
  { id: 'all', label: 'All', category: null },
  { id: 'code', label: 'Code', category: 'Coding & Agents' },
  { id: 'open-source', label: 'Open Source', category: 'Open Source & Dev' },
  { id: 'visuals', label: 'Visuals', category: 'Image & Video' },
  { id: 'audio', label: 'Audio', category: 'Music & Audio' },
];

const ROTATING_EXAMPLES = [
  'Build a full-stack app for $0...',
  'Run private local AI offline...',
  'Generate studio vocals free...',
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
  const [activeDomain, setActiveDomain] = useState<DomainTriggerId>('all');
  const [showRecipes, setShowRecipes] = useState(false);
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);

  const [selectedToolId, setSelectedToolId] = useState<string>(
    dataset.models[0]?.id || ''
  );
  const [isConsoleLocking, setIsConsoleLocking] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeContext, setActiveContext] = useState<PromptContextChip | null>(
    null
  );
  const [editablePrompt, setEditablePrompt] = useState('');

  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeComplianceDoc, setActiveComplianceDoc] =
    useState<ComplianceDocId | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const prevActiveToolRef = useRef<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const showToast = (message = 'Copied. Ready to paste.') => {
    setToastText(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2600);
  };

  // Cycle rotating real-world goals every 3.5s when input is empty
  useEffect(() => {
    if (query.trim() !== '') return;
    const interval = window.setInterval(() => {
      setExampleIndex((prev) => (prev + 1) % ROTATING_EXAMPLES.length);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [query]);

  const activeCategory: ToolCategory | null = useMemo(() => {
    return (
      DOMAIN_TRIGGERS.find((d) => d.id === activeDomain)?.category ?? null
    );
  }, [activeDomain]);

  const rankedResults = useMemo(() => {
    return routeModels(dataset.models, query);
  }, [query]);

  const filteredResults = useMemo(() => {
    return rankedResults.filter(({ model }) => {
      if (noSignupOnly && !model.noSignup) return false;
      if (activeCategory && model.category !== activeCategory) return false;
      return true;
    });
  }, [rankedResults, activeCategory, noSignupOnly]);

  const freeAndOpenModels = useMemo(() => {
    return filteredResults
      .filter(({ model }) => model.status === 'green')
      .map(({ model }) => model);
  }, [filteredResults]);

  const cappedTierModels = useMemo(() => {
    return filteredResults
      .filter(({ model }) => model.status === 'yellow')
      .map(({ model }) => model);
  }, [filteredResults]);

  const orderedVisibleModels = useMemo(() => {
    return [...freeAndOpenModels, ...cappedTierModels];
  }, [freeAndOpenModels, cappedTierModels]);

  // Keep active selection aligned with visible list (auto-picks top match on search/filter)
  useEffect(() => {
    if (orderedVisibleModels.length === 0) return;
    const stillVisible = orderedVisibleModels.some(
      (m) => m.id === selectedToolId
    );
    if (!stillVisible || query.trim() !== '') {
      setSelectedToolId(orderedVisibleModels[0].id);
    }
  }, [orderedVisibleModels, selectedToolId, query]);

  const activeTool: RadarModel | null = useMemo(() => {
    if (orderedVisibleModels.length === 0) return null;
    return (
      orderedVisibleModels.find((m) => m.id === selectedToolId) ??
      orderedVisibleModels[0]
    );
  }, [orderedVisibleModels, selectedToolId]);

  // Subtle emerald border/glow lock transition when a new tool is selected
  useEffect(() => {
    const currentId = activeTool?.id ?? null;
    if (!currentId) return;
    if (prevActiveToolRef.current && prevActiveToolRef.current !== currentId) {
      setIsConsoleLocking(true);
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        setIsConsoleLocking(false);
      }, 240);
    }
    prevActiveToolRef.current = currentId;
  }, [activeTool?.id]);

  // Sync editable prompt when active tool, query, or context synth chip changes
  useEffect(() => {
    if (!activeTool) {
      setEditablePrompt('');
      return;
    }
    setEditablePrompt(synthesizePrompt(activeTool, query, activeContext));
  }, [activeTool, query, activeContext]);

  // Keyboard navigation: `/` focuses search, `Esc` closes sheet/clears query, `↑` / `↓` steps list rows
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

      if (e.key === 'Escape') {
        if (mobileSheetOpen) {
          setMobileSheetOpen(false);
          return;
        }
        if (!activeComplianceDoc) {
          if (isTyping) {
            (document.activeElement as HTMLElement)?.blur();
          }
          if (query.trim()) {
            setQuery('');
          }
        }
        return;
      }

      if (
        !isTyping &&
        !showRecipes &&
        !activeComplianceDoc &&
        orderedVisibleModels.length > 0 &&
        (e.key === 'ArrowDown' || e.key === 'ArrowUp')
      ) {
        e.preventDefault();
        const currentIndex = orderedVisibleModels.findIndex(
          (m) => m.id === activeTool?.id
        );
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextIndex =
          currentIndex === -1
            ? 0
            : (currentIndex + delta + orderedVisibleModels.length) %
              orderedVisibleModels.length;
        const nextModel = orderedVisibleModels[nextIndex];
        if (nextModel) {
          setSelectedToolId(nextModel.id);
          rowRefs.current[nextModel.id]?.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth',
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeComplianceDoc,
    activeTool,
    mobileSheetOpen,
    orderedVisibleModels,
    query,
    showRecipes,
  ]);

  const spotlightTool = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === 'freebuff') || dataset.models[0]
    );
  }, []);

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleCommandSubmit = (e: FormEvent) => {
    e.preventDefault();
    setShowRecipes(false);
    if (!query.trim()) {
      const cleanExample = ROTATING_EXAMPLES[exampleIndex]
        .replace(/\.\.\.$/, '')
        .trim();
      setQuery(cleanExample);
    } else if (activeTool) {
      void handleCopyText(
        editablePrompt || activeTool.starterPrompt,
        `Prompt ready for ${activeTool.name}.`
      );
    }
  };

  const handleSelectRow = (model: RadarModel) => {
    setSelectedToolId(model.id);
    if (window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const handleCopyAndLaunch = (model: RadarModel) => {
    const textToCopy = editablePrompt.trim() || model.starterPrompt;
    void copyToClipboard(textToCopy);
    showToast(`Prompt copied — launching ${model.name}...`);
  };

  const handleShareRadar = async () => {
    const summary = buildRadarSummary(
      dataset.brandName,
      dataset.tagline,
      dataset.lastChecked,
      dataset.models,
      activeCategory || 'All'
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

  const handleResetFilters = () => {
    setQuery('');
    setActiveDomain('all');
    setNoSignupOnly(false);
    setShowRecipes(false);
    setActiveContext(null);
  };

  const renderListRow = (model: RadarModel) => {
    const isActive = activeTool?.id === model.id;
    const isLiveFree = model.status === 'green';

    return (
      <button
        key={model.id}
        ref={(el) => {
          rowRefs.current[model.id] = el;
        }}
        type="button"
        onClick={() => handleSelectRow(model)}
        aria-current={isActive ? 'true' : undefined}
        className={`block w-full cursor-pointer overflow-hidden rounded-xl px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
          isActive
            ? 'border-l-2 border-[#10B981] bg-white/[0.06]'
            : 'border-l-2 border-transparent hover:bg-white/[0.03]'
        }`}
      >
        {/* Row Line 1: Status dot + Full tool name (never truncated) + compact freeReality */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isLiveFree ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
              }`}
              aria-hidden="true"
            />
            <span className="font-display text-sm font-semibold leading-snug tracking-tight text-white sm:text-[15px]">
              {model.name}
            </span>
          </div>

          <span
            className={`shrink-0 pt-0.5 font-mono text-[10px] font-medium tabular-nums tracking-wide whitespace-nowrap ${
              isLiveFree ? 'text-[#10B981]' : 'text-[#F59E0B]'
            }`}
          >
            {model.freeReality}
          </span>
        </div>

        {/* Row Line 2: Clean single-line description truncated with proper right breathing room */}
        <p className="mt-1 w-full truncate pl-[18px] pr-1 text-xs text-[#9CA3AF]">
          {model.purpose}
        </p>
      </button>
    );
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
          setShowRecipes(false);
          setActiveDomain('all');
          setNoSignupOnly(false);
          setQuery(toolName);
          if (window.innerWidth < 1024) {
            setMobileSheetOpen(true);
          }
          inputRef.current?.focus();
        }}
      />

      {/* Existing Brand Header: Custom SVG radar-ghost logo, freeainexus., Verified Today, Share Status */}
      <TopNav
        brandName={dataset.brandName}
        justShared={justShared}
        onShareStatus={handleShareRadar}
      />

      <main className="mx-auto max-w-7xl overflow-x-clip px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
        {/* Hero & Command Lens Backdrop with Concentric Emerald Sonar Glow */}
        <section aria-label="Command workbench header" className="relative">
          {/* Ultra-subtle concentric emerald sonar glow + faint 1px circular rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 -z-0 flex h-[320px] w-[680px] -translate-x-1/2 items-center justify-center"
          >
            <div className="absolute h-64 w-[520px] rounded-full bg-[radial-gradient(ellipse_at_50%_50%,rgba(16,185,129,0.14),rgba(16,185,129,0.03)_48%,transparent_72%)] blur-2xl" />
            <div className="absolute h-[260px] w-[260px] rounded-full border border-[#10B981]/[0.08]" />
            <div className="absolute h-[410px] w-[410px] rounded-full border border-[#10B981]/[0.04]" />
          </div>

          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white text-balance sm:text-4xl sm:leading-[1.12]">
              Stop hitting fake &lsquo;free&rsquo; paywalls. Find what&rsquo;s actually free in AI today.
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-[#9CA3AF] sm:text-sm">
              {dataset.tagline}
            </p>
          </div>

          {/* 1. UNIFIED COMMAND LENS BAR (TOP) */}
          <form onSubmit={handleCommandSubmit} className="relative z-10 mt-5">
            <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#11141B]/90 px-4 py-1.5 shadow-xl backdrop-blur-2xl transition-colors focus-within:border-[#10B981]/50 lg:flex-row lg:items-center lg:gap-6">
              {/* Left: Live Rotating Intent Search Input */}
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Search
                  className="h-4 w-4 shrink-0 text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <label htmlFor="command-lens-input" className="sr-only">
                  Search free AI tools or describe your goal
                </label>
                <input
                  ref={inputRef}
                  id="command-lens-input"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setShowRecipes(false);
                    setQuery(e.target.value);
                  }}
                  placeholder={ROTATING_EXAMPLES[exampleIndex]}
                  className="min-h-[42px] w-full min-w-0 bg-transparent text-sm text-white placeholder:text-[#9CA3AF]/65 focus:outline-none"
                />
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#9CA3AF] transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Right: Inline Domain Triggers + Mode Switches */}
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-white/[0.07] pt-1.5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
                <div
                  role="group"
                  aria-label="Filter by domain"
                  className="flex items-center gap-4"
                >
                  {DOMAIN_TRIGGERS.map((domain) => {
                    const isActive = !showRecipes && activeDomain === domain.id;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setShowRecipes(false);
                          setActiveDomain(domain.id);
                        }}
                        className={`relative py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#10B981] ${
                          isActive
                            ? 'text-white'
                            : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        <span>{domain.label}</span>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    aria-pressed={showRecipes}
                    onClick={() => setShowRecipes((prev) => !prev)}
                    className={`relative py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#10B981] ${
                      showRecipes
                        ? 'text-[#10B981]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <span>⚡ $0 Recipes</span>
                    {showRecipes && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-pressed={noSignupOnly}
                    onClick={() => {
                      setShowRecipes(false);
                      setNoSignupOnly((prev) => !prev);
                    }}
                    className={`relative py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#10B981] ${
                      noSignupOnly && !showRecipes
                        ? 'text-[#10B981]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <span>No Sign-Up</span>
                    {noSignupOnly && !showRecipes && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.9)]"
                      />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </section>

        {/* 2. MAIN STAGE: $0 RECIPES PIPELINE VIEW OR VIEWPORT-LOCKED 2-PANE WORKBENCH */}
        <section id="workbench" className="mt-6">
          {showRecipes ? (
            <RecipesGrid onCopyPrompt={handleCopyText} />
          ) : orderedVisibleModels.length > 0 ? (
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* LEFT PANE (lg:col-span-5 — Viewport-Locked Scrollable Radar Stream) */}
              <div className="radar-scroll space-y-5 lg:col-span-5 lg:max-h-[640px] lg:overflow-y-auto lg:pr-2">
                {freeAndOpenModels.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between px-4">
                      <h2 className="font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
                        100% FREE &amp; OPEN SOURCE
                      </h2>
                      <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                        {freeAndOpenModels.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {freeAndOpenModels.map((model) => renderListRow(model))}
                    </div>
                  </div>
                )}

                {cappedTierModels.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between px-4">
                      <h2 className="font-mono text-[11px] font-semibold tracking-wider text-[#F59E0B] uppercase">
                        CAPPED FREE TIERS
                      </h2>
                      <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                        {cappedTierModels.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {cappedTierModels.map((model) => renderListRow(model))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT PANE (lg:col-span-7 — Matching-Height Live Execution Console) */}
              <div className="hidden lg:col-span-7 lg:block">
                {activeTool && (
                  <ExecutionConsole
                    model={activeTool}
                    editablePrompt={editablePrompt}
                    activeContext={activeContext}
                    isLocking={isConsoleLocking}
                    onChangePrompt={setEditablePrompt}
                    onToggleContext={(chip) =>
                      setActiveContext((prev) => (prev === chip ? null : chip))
                    }
                    onResetPrompt={() => {
                      setActiveContext(null);
                      setEditablePrompt(activeTool.starterPrompt);
                    }}
                    onCopyAndLaunch={handleCopyAndLaunch}
                    onCopyText={handleCopyText}
                    onShareCard={handleShareCard}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-[#11141B] px-6 py-14 text-center">
              <p className="text-sm text-[#9CA3AF]">
                No verified free tools matched
                {query.trim() ? ` “${query}”` : ''}
                {activeCategory ? ` in ${activeCategory}` : ''}
                {noSignupOnly ? ' with No Sign-Up' : ''}.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Workbench</span>
              </button>
            </div>
          )}
        </section>

        {/* 4. RADAR PICK Spotlight Aligned Flush Below the 2-Pane Workbench */}
        <div className="mt-8">
          <SponsorSlot spotlightTool={spotlightTool} />
        </div>
      </main>

      <Footer
        lastChecked={dataset.lastChecked}
        onOpenDoc={(doc) => setActiveComplianceDoc(doc)}
      />

      {/* Mobile Slide-Up Execution Sheet (< lg) */}
      {mobileSheetOpen && activeTool && !showRecipes && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeTool.name} execution console`}
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileSheetOpen(false);
            }
          }}
        >
          <div className="max-h-[88vh] w-full overflow-y-auto rounded-t-2xl bg-[#0B0D11] p-2 shadow-2xl">
            <ExecutionConsole
              model={activeTool}
              editablePrompt={editablePrompt}
              activeContext={activeContext}
              isLocking={isConsoleLocking}
              onChangePrompt={setEditablePrompt}
              onToggleContext={(chip) =>
                setActiveContext((prev) => (prev === chip ? null : chip))
              }
              onResetPrompt={() => {
                setActiveContext(null);
                setEditablePrompt(activeTool.starterPrompt);
              }}
              onCopyAndLaunch={handleCopyAndLaunch}
              onCopyText={handleCopyText}
              onShareCard={handleShareCard}
              onCloseMobileSheet={() => setMobileSheetOpen(false)}
            />
          </div>
        </div>
      )}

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
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#11141B]/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-xl"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
