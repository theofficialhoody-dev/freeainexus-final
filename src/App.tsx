import { Check, ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { GhostMascot } from './components/BrandLogo';
import { ComplianceDocId, ComplianceModal } from './components/ComplianceModal';
import { ExecutionConsole } from './components/ExecutionConsole';
import { Footer } from './components/Footer';
import { LiveTelemetryBar } from './components/LiveTelemetryBar';
import { SponsorSlot } from './components/SponsorSlot';
import { ToolCard } from './components/ToolCard';
import { ToolDetailModal } from './components/ToolDetailModal';
import { TopNav } from './components/TopNav';
import { HUMAN_GOALS, HumanGoal, shuffleGoals } from './data/humanGoals';
import rawModelsData from './data/models.json';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import { PromptContextChip, RadarDataset, RadarModel } from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  getFreeTierBadge,
  getSetupBadge,
  isWebReady,
  routeModels,
  synthesizeHorizonPrompt,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

const ITEMS_PER_PAGE = 12;

function getPaginationItems(
  currentPage: number,
  totalPages: number
): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    items.push('ellipsis');
  }
  for (let p = start; p <= end; p++) {
    items.push(p);
  }
  if (end < totalPages - 1) {
    items.push('ellipsis');
  }
  items.push(totalPages);
  return items;
}

type IndexFilterId =
  | 'all'
  | 'beginner-basics'
  | 'write-research'
  | 'build-code'
  | 'images-video'
  | 'music-voice';

type AttributeFilterId = 'no-signup' | 'open-source' | 'unlimited' | 'just-added';

const INDEX_FILTERS: {
  id: IndexFilterId;
  label: string;
  featured?: boolean;
}[] = [
  { id: 'all', label: `All (${dataset.models.length})` },
  { id: 'beginner-basics', label: 'Beginner Basics', featured: true },
  { id: 'write-research', label: 'Write & Research' },
  { id: 'build-code', label: 'Build & Code' },
  { id: 'images-video', label: 'Images & Video' },
  { id: 'music-voice', label: 'Music & Voice' },
];

const ATTRIBUTE_FILTERS: { id: AttributeFilterId; label: string }[] = [
  { id: 'no-signup', label: 'No Sign-Up' },
  { id: 'open-source', label: 'Open Source' },
  { id: 'unlimited', label: 'Unlimited $0' },
  { id: 'just-added', label: 'Just Added' },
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
    textarea.className = 'fixed top-0 left-0 opacity-0 pointer-events-none';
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
  const [goalDeck, setGoalDeck] = useState<HumanGoal[]>(() =>
    shuffleGoals(HUMAN_GOALS)
  );
  const [goalIndex, setGoalIndex] = useState(0);
  const [useGoalSpotlight, setUseGoalSpotlight] = useState(true);
  const [activeFilter, setActiveFilter] = useState<IndexFilterId>('all');
  const [activeAttributes, setActiveAttributes] = useState<Set<AttributeFilterId>>(
    () => new Set<AttributeFilterId>()
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllPages, setShowAllPages] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);

  const initialGoal = goalDeck[0] ?? HUMAN_GOALS[0];
  const [selectedToolId, setSelectedToolId] = useState<string>(
    initialGoal.primaryToolId
  );
  const [modalModel, setModalModel] = useState<RadarModel | null>(null);
  const [sonarPulse, setSonarPulse] = useState(false);
  const [sonarShockwave, setSonarShockwave] = useState(false);
  const [conduitNonce, setConduitNonce] = useState(0);
  const [ghostHopping, setGhostHopping] = useState(false);
  const [activePreset, setActivePreset] = useState<PromptContextChip | null>(
    null
  );
  const [editablePrompt, setEditablePrompt] = useState<string>(
    () => initialGoal.starterPrompt
  );

  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeComplianceDoc, setActiveComplianceDoc] =
    useState<ComplianceDocId | null>(null);

  const { visits, launches, trackLaunch } = useLiveMetrics();

  const [knownIds, setKnownIds] = useState<Set<string>>(() => new Set<string>());
  const [hasLoadedKnown, setHasLoadedKnown] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const directoryGridRef = useRef<HTMLDivElement>(null);
  const filtersPopoverRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const conduitTimerRef = useRef<number | null>(null);

  const showToast = (message = 'Copied. Ready to paste.') => {
    setToastText(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2600);
  };

  const triggerSonarPulse = () => {
    setSonarPulse(true);
    if (pulseTimerRef.current) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setSonarPulse(false);
    }, 450);
  };

  const triggerOpticalConduitPulse = () => {
    setConduitNonce((prev) => prev + 1);
    setGhostHopping(true);
    setSonarShockwave(true);
    if (conduitTimerRef.current) {
      window.clearTimeout(conduitTimerRef.current);
    }
    conduitTimerRef.current = window.setTimeout(() => {
      setGhostHopping(false);
      setSonarShockwave(false);
    }, 840);
  };

  const scrollToLens = () => {
    window.requestAnimationFrame(() => {
      lensRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  // `/` focuses inline goal input, `Esc` clears or blurs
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

      if (e.key === 'Escape' && !activeComplianceDoc && !modalModel) {
        if (isTyping) {
          (document.activeElement as HTMLElement)?.blur();
        }
        if (query.trim()) {
          setQuery('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeComplianceDoc, modalModel, query]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('freeainexus_known_ids');
      const prev = raw
        ? new Set<string>(raw.split(',').filter(Boolean))
        : new Set<string>();
      setKnownIds(prev);
    } catch {
      setKnownIds(new Set<string>());
    }
    setHasLoadedKnown(true);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'freeainexus_known_ids',
        dataset.models.map((m) => m.id).join(',')
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const searchRanked = useMemo(() => {
    return routeModels(dataset.models, query);
  }, [query]);

  // Auto-lock #1 match into the single Hero Featured Spotlight Card when typing
  useEffect(() => {
    if (!query.trim() || searchRanked.length === 0) return;
    const matchedModel = searchRanked[0].model;
    setUseGoalSpotlight(false);
    setSelectedToolId(matchedModel.id);
    setActivePreset(null);
    setEditablePrompt(matchedModel.starterPrompt);
    triggerSonarPulse();
  }, [query, searchRanked]);

  useEffect(() => {
    setCurrentPage(1);
    setShowAllPages(false);
  }, [query, activeFilter, activeAttributes]);

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        filtersPopoverRef.current &&
        !filtersPopoverRef.current.contains(e.target as Node)
      ) {
        setFiltersOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFiltersOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [filtersOpen]);

  const latestAdditions = useMemo(() => {
    if (!hasLoadedKnown || knownIds.size === 0) {
      return dataset.models.slice(-6);
    }
    const fresh = dataset.models.filter((m) => !knownIds.has(m.id));
    if (fresh.length === 0) return dataset.models.slice(-6);
    return fresh;
  }, [knownIds, hasLoadedKnown]);

  const indexedModels = useMemo(() => {
    const filtered = searchRanked
      .filter(({ model }) => {
        if (activeFilter === 'beginner-basics' && !isWebReady(model)) {
          return false;
        }
        if (
          activeFilter === 'write-research' &&
          model.category !== 'Chat & Research'
        ) {
          return false;
        }
        if (
          activeFilter === 'build-code' &&
          model.category !== 'Coding & Agents'
        ) {
          return false;
        }
        if (
          activeFilter === 'images-video' &&
          model.category !== 'Image & Video'
        ) {
          return false;
        }
        if (
          activeFilter === 'music-voice' &&
          model.category !== 'Music & Audio'
        ) {
          return false;
        }

        if (activeAttributes.has('no-signup') && !model.noSignup) {
          return false;
        }
        if (
          activeAttributes.has('open-source') &&
          model.category !== 'Open Source & Dev'
        ) {
          return false;
        }
        if (activeAttributes.has('unlimited') && model.status !== 'green') {
          return false;
        }
        if (
          activeAttributes.has('just-added') &&
          !latestAdditions.some((m) => m.id === model.id)
        ) {
          return false;
        }

        return true;
      })
      .map(({ model }) => model);

    // Curate top 3 everyday browser picks for All and Beginner Basics
    if (
      (activeFilter === 'all' || activeFilter === 'beginner-basics') &&
      activeAttributes.size === 0 &&
      !query.trim()
    ) {
      const priority =
        activeFilter === 'all'
          ? ['notebooklm', 'google-gemini-web', 'perplexity-free']
          : [
              'notebooklm',
              'google-gemini-web',
              'perplexity-free',
              'chatgpt-free',
              'duck-ai',
              'deepseek-chat',
            ];
      return [...filtered].sort((a, b) => {
        const ai = priority.indexOf(a.id);
        const bi = priority.indexOf(b.id);
        if (ai !== -1 || bi !== -1) {
          return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        }
        return 0;
      });
    }

    return filtered;
  }, [searchRanked, activeFilter, activeAttributes, latestAdditions, query]);

  const activeTool: RadarModel = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === selectedToolId) ?? dataset.models[0]
    );
  }, [selectedToolId]);

  // Zero-contradiction spotlight strip: never show the same AI active in hero spotlight
  const spotlightTool: RadarModel = useMemo(() => {
    if (activeTool.id !== 'freebuff') {
      return (
        dataset.models.find((m) => m.id === 'freebuff') || dataset.models[0]
      );
    }
    return (
      dataset.models.find((m) => m.id === 'google-ai-studio') ||
      dataset.models.find((m) => m.id === 'notebooklm') ||
      dataset.models[1] ||
      dataset.models[0]
    );
  }, [activeTool.id]);

  const activeGoal = goalDeck[goalIndex] ?? HUMAN_GOALS[0];
  const activeGoalSpotlight = useGoalSpotlight ? activeGoal : null;

  const activateTool = (model: RadarModel) => {
    setUseGoalSpotlight(false);
    setSelectedToolId(model.id);
    setActivePreset(null);
    setEditablePrompt(model.starterPrompt);
    triggerSonarPulse();
  };

  const handleCycleIntent = () => {
    const currentId = goalDeck[goalIndex]?.id;
    let deck = goalDeck;
    let nextIdx = goalIndex + 1;

    if (nextIdx >= deck.length) {
      deck = shuffleGoals(HUMAN_GOALS, currentId);
      setGoalDeck(deck);
      nextIdx = 0;
    }

    const nextGoal = deck[nextIdx] ?? HUMAN_GOALS[0];
    setGoalIndex(nextIdx);
    setUseGoalSpotlight(true);
    setQuery('');
    setSelectedToolId(nextGoal.primaryToolId);
    setActivePreset(null);
    setEditablePrompt(nextGoal.starterPrompt);
    triggerSonarPulse();
    triggerOpticalConduitPulse();
  };

  const handleSelectPreset = (preset: PromptContextChip) => {
    const nextPreset = activePreset === preset ? null : preset;
    setActivePreset(nextPreset);
    setEditablePrompt(synthesizeHorizonPrompt(activeTool, '', nextPreset));
    triggerSonarPulse();
  };

  const handleInlineSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerSonarPulse();
    void handleCopyText(
      editablePrompt || activeTool.starterPrompt,
      `Prompt ready for ${activeTool.name}.`
    );
    scrollToLens();
  };

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleCopyAndLaunch = (model: RadarModel) => {
    const textToCopy =
      editablePrompt.trim() ||
      activeGoalSpotlight?.starterPrompt ||
      model.starterPrompt;
    void copyToClipboard(textToCopy);
    trackLaunch();
    showToast(`Prompt copied — launching ${model.name}...`);
  };

  const handleLaunchStackStep = (model: RadarModel) => {
    trackLaunch();
    showToast(`Opening ${model.name}...`);
  };

  const handleShareRadar = async () => {
    const categoryScope =
      activeFilter === 'build-code'
        ? 'Coding & Agents'
        : activeAttributes.has('open-source')
          ? 'Open Source & Dev'
          : activeFilter === 'write-research'
            ? 'Chat & Research'
            : activeFilter === 'images-video'
              ? 'Image & Video'
              : activeFilter === 'music-voice'
                ? 'Music & Audio'
                : 'All';
    const summary = buildRadarSummary(
      dataset.brandName,
      dataset.tagline,
      dataset.lastChecked,
      dataset.models,
      categoryScope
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

  const flagships = indexedModels.slice(0, 3);
  const remainingModels = indexedModels.slice(3);
  const totalPages = Math.max(
    1,
    Math.ceil(remainingModels.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleModels = showAllPages
    ? remainingModels
    : remainingModels.slice(
        (safePage - 1) * ITEMS_PER_PAGE,
        safePage * ITEMS_PER_PAGE
      );
  const paginationItems = getPaginationItems(safePage, totalPages);

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages));
    setShowAllPages(false);
    setCurrentPage(clamped);
    window.requestAnimationFrame(() => {
      directoryGridRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  return (
    <div
      id="top"
      className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#080A0E] to-[#0B0D11] text-white"
    >
      {/* Centered Symmetrical Background Radar Field */}
      <AmbientRadarField
        models={dataset.models}
        pulse={sonarPulse}
        sonarShockwave={sonarShockwave}
        shockwaveNonce={conduitNonce}
      />

      {/* Top Navigation */}
      <TopNav
        brandName={dataset.brandName}
        verifiedCount={dataset.models.length}
        alerts={dataset.paywallAlerts}
        activeAlertIndex={alertIndex}
        justShared={justShared}
        onNextAlert={() =>
          setAlertIndex((prev) => (prev + 1) % dataset.paywallAlerts.length)
        }
        onSelectAlertTarget={(toolName) => {
          const matched = dataset.models.find((m) =>
            m.name.toLowerCase().includes(toolName.toLowerCase())
          );
          if (matched) {
            setQuery('');
            activateTool(matched);
            triggerOpticalConduitPulse();
            scrollToLens();
          } else {
            setQuery(toolName);
          }
        }}
        onShareStatus={handleShareRadar}
      />

      <main className="relative z-10 px-4 pb-16 pt-16 sm:px-6 sm:pt-20">
        {/* 1. PURE HERO STAGE WITH SUBTLE RADIAL VIGNETTE */}
        <section
          aria-label="Interactive Ghost Mascot goal selector"
          className="relative mx-auto max-w-6xl text-center"
        >
          {/* Subtle dark vignette so glowing radar nodes shine through cleanly */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-8 -inset-y-10 -z-10 rounded-full bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,rgba(8,10,14,0.72)_0%,rgba(8,10,14,0.34)_52%,transparent_80%)]"
          />

          <p className="mb-6 inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981] backdrop-blur-md sm:text-xs">
            VERIFIED 100% FREE AI TOOLS, CODING AGENTS &amp; OPEN-SOURCE
          </p>

          {/* Stationary Smoked-Glass Pulse Medallion */}
          <div className="mx-auto mb-4 flex flex-col items-center">
            <button
              type="button"
              onClick={handleCycleIntent}
              aria-label={`Current goal: ${activeGoal.label}. Tap to shuffle another free goal or $0 tool stack.`}
              className="group relative flex h-[88px] w-[88px] cursor-pointer items-center justify-center rounded-full border border-[#10B981]/40 bg-[#0B0D11]/50 shadow-[0_0_32px_rgba(16,185,129,0.22)] backdrop-blur-xl transition-all duration-200 hover:border-[#10B981] hover:shadow-[0_0_42px_rgba(16,185,129,0.4)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              {ghostHopping && (
                <span
                  key={`ripple-${conduitNonce}`}
                  aria-hidden="true"
                  className="ghost-ripple-emit pointer-events-none absolute inset-0 rounded-full border border-[#10B981]"
                />
              )}
              <GhostMascot
                key={`ghost-${conduitNonce}`}
                size={62}
                hopping={ghostHopping}
              />
            </button>
            <span className="mt-2 font-mono text-[10px] tracking-[0.2em] text-[#10B981]/80 uppercase">
              TAP TO SHUFFLE ↻
            </span>
          </div>

          <h1 className="font-display text-center text-[clamp(1.3rem,3.3vw,3.05rem)] font-bold leading-[1.2] tracking-tight text-white sm:whitespace-nowrap">
            <span>I want to </span>
            <span className="text-[#10B981] drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              {activeGoal.label}
            </span>
            <span> for $0.</span>
          </h1>

          {/* Frameless Bottom-Bordered Search Bar */}
          <form
            onSubmit={handleInlineSubmit}
            className="mx-auto mt-8 max-w-xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.16] pb-3 transition-colors focus-within:border-[#10B981]">
              <Search
                className="h-4 w-4 shrink-0 text-[#9CA3AF]/75"
                aria-hidden="true"
              />
              <label htmlFor="horizon-goal-input" className="sr-only">
                Or type any goal directly
              </label>
              <input
                ref={inputRef}
                id="horizon-goal-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tell us what you want to do..."
                className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-[#9CA3AF]/65 focus:outline-none sm:text-base"
              />
              {query.trim() ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] transition-colors hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden shrink-0 font-mono text-[11px] text-[#9CA3AF]/55 sm:inline-block">
                  /
                </kbd>
              )}
            </div>
          </form>
        </section>

        {/* 2. ONE UNIFIED HERO FEATURED SPOTLIGHT CARD (ZERO DUPLICATION) */}
        <div className="mt-10 sm:mt-12">
          <ExecutionConsole
            ref={lensRef}
            model={activeTool}
            activeGoal={activeGoalSpotlight}
            allModels={dataset.models}
            editablePrompt={editablePrompt}
            activePreset={activePreset}
            isLocking={sonarPulse || sonarShockwave}
            onChangePrompt={setEditablePrompt}
            onSelectPreset={handleSelectPreset}
            onResetPrompt={() => {
              setActivePreset(null);
              setEditablePrompt(
                activeGoalSpotlight?.starterPrompt || activeTool.starterPrompt
              );
            }}
            onCopyAndLaunch={handleCopyAndLaunch}
            onLaunchStackStep={handleLaunchStackStep}
            onCopyText={handleCopyText}
            onShareCard={handleShareCard}
          />
        </div>

        {/* 3. OUTCOME-DRIVEN DIRECTORY */}
        <section
          aria-label="Verified free AI directory"
          className="mx-auto mt-20 max-w-6xl"
        >
          {/* Clean 1-Row Primary Filter Bar + Smoked-Glass Filters Popover */}
          <div className="relative z-20 flex flex-col gap-3 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-center lg:justify-between">
            <nav
              aria-label="Filter AI tools by outcome"
              className="flex flex-wrap items-center gap-2 lg:flex-nowrap"
            >
              {INDEX_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id;
                const isFeatured = Boolean(filter.featured);

                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveFilter(filter.id);
                      setCurrentPage(1);
                      setShowAllPages(false);
                    }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isActive
                        ? 'border-[#10B981] bg-[#10B981] text-[#06080B]'
                        : isFeatured
                          ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981] hover:border-[#10B981]/70 hover:bg-[#10B981]/15'
                          : 'border-white/[0.1] bg-white/[0.025] text-[#D1D5DB] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center justify-between gap-3 lg:justify-end">
              <div ref={filtersPopoverRef} className="relative">
                <button
                  type="button"
                  aria-expanded={filtersOpen}
                  aria-haspopup="true"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap backdrop-blur-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    activeAttributes.size > 0 || filtersOpen
                      ? 'border-[#10B981]/45 bg-[#0B0D11]/45 text-white'
                      : 'border-white/[0.1] bg-[#0B0D11]/25 text-[#D1D5DB] hover:border-white/25 hover:bg-[#0B0D11]/40 hover:text-white'
                  }`}
                >
                  {activeAttributes.size > 0 && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.85)]"
                    />
                  )}
                  <span>Filters</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#9CA3AF] transition-transform duration-150 ${
                      filtersOpen ? 'rotate-180 text-[#10B981]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {filtersOpen && (
                  <div
                    role="group"
                    aria-label="Additional filter options"
                    className="support-popover-enter absolute left-0 top-full z-40 mt-2 w-52 rounded-2xl border border-white/15 bg-[#0D1016]/95 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl lg:left-auto lg:right-0"
                  >
                    <div className="space-y-1">
                      {ATTRIBUTE_FILTERS.map((attr) => {
                        const checked = activeAttributes.has(attr.id);
                        return (
                          <button
                            key={attr.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => {
                              setActiveAttributes((prev) => {
                                const next = new Set(prev);
                                if (next.has(attr.id)) {
                                  next.delete(attr.id);
                                } else {
                                  next.add(attr.id);
                                }
                                return next;
                              });
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                              checked
                                ? 'bg-[#10B981]/15 text-[#10B981]'
                                : 'text-[#D1D5DB] hover:bg-white/[0.06] hover:text-white'
                            }`}
                          >
                            <span>{attr.label}</span>
                            <span
                              aria-hidden="true"
                              className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                                checked
                                  ? 'border-[#10B981] bg-[#10B981] text-[#06080B]'
                                  : 'border-white/20 bg-transparent'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeAttributes.size > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveAttributes(new Set())}
                        className="mt-2 w-full border-t border-white/[0.08] px-3 pt-2 pb-1 text-center font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors hover:text-[#10B981]"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                )}
              </div>

              <span className="shrink-0 font-mono text-xs tabular-nums text-[#9CA3AF]/75">
                {indexedModels.length} tools
              </span>
            </div>
          </div>

          {indexedModels.length > 0 ? (
            <div className="mt-8 space-y-6">
              {/* Top Curated Shelf — 3 Spacious Smoked-Glass Outcome Cards */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {flagships.map((model) => {
                  const freeBadge = getFreeTierBadge(model);
                  const setupLabel = getSetupBadge(model);
                  const webReady = isWebReady(model);
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setModalModel(model)}
                      className="group flex h-full w-full flex-col justify-between gap-5 rounded-2xl border border-white/[0.08] border-t-white/[0.15] bg-[#0B0D11]/25 p-6 text-left backdrop-blur-xl transition-all duration-200 hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-[#10B981]">
                            {model.name}
                          </h3>
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium whitespace-nowrap ${
                              freeBadge.tone === 'emerald'
                                ? 'border-[#10B981]/30 bg-[#10B981]/[0.09] text-[#10B981]'
                                : 'border-amber-400/25 bg-amber-400/[0.07] text-amber-300'
                            }`}
                          >
                            {freeBadge.label}
                          </span>
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
                          {model.purpose}
                        </p>
                      </div>

                      <div className="space-y-4">
                        <p className="rounded-xl border border-white/[0.08] bg-[#0B0D11]/30 px-4 py-3 text-xs leading-relaxed text-white/90 backdrop-blur-md">
                          “{model.starterPrompt}”
                        </p>
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                              webReady
                                ? 'border-[#10B981]/25 bg-[#10B981]/[0.08] text-[#10B981]'
                                : 'border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]'
                            }`}
                          >
                            {setupLabel}
                          </span>
                          <span className="font-medium text-[#10B981]">
                            Explore →
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 3-Column Crystal Smoked-Glass Directory Grid + Classic Numbered Pagination */}
              {visibleModels.length > 0 && (
                <div
                  ref={directoryGridRef}
                  className="scroll-mt-8 space-y-6"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {visibleModels.map((model) => (
                      <ToolCard
                        key={model.id}
                        model={model}
                        onSelect={(selected) => setModalModel(selected)}
                        onLaunch={(launched) => {
                          trackLaunch();
                          showToast(`Opening ${launched.name}...`);
                        }}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <nav
                      aria-label="Directory pagination"
                      className="flex flex-wrap items-center justify-center gap-1.5 pt-2 sm:gap-2"
                    >
                      {!showAllPages && (
                        <>
                          <button
                            type="button"
                            disabled={safePage === 1}
                            onClick={() => handlePageChange(safePage - 1)}
                            className="inline-flex h-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D11]/25 px-3 font-mono text-xs font-medium text-[#D1D5DB] backdrop-blur-xl transition-all hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/10 disabled:hover:bg-[#0B0D11]/25 disabled:hover:text-[#D1D5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
                          >
                            ← Prev
                          </button>

                          {paginationItems.map((item, idx) =>
                            item === 'ellipsis' ? (
                              <span
                                key={`ellipsis-${idx}`}
                                aria-hidden="true"
                                className="inline-flex h-9 w-7 items-center justify-center font-mono text-xs text-[#9CA3AF]"
                              >
                                …
                              </span>
                            ) : (
                              <button
                                key={item}
                                type="button"
                                aria-current={
                                  safePage === item ? 'page' : undefined
                                }
                                onClick={() => handlePageChange(item)}
                                className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2.5 font-mono text-xs font-medium tabular-nums backdrop-blur-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                                  safePage === item
                                    ? 'border-[#10B981] bg-[#10B981] text-[#06080B]'
                                    : 'border-white/10 bg-[#0B0D11]/25 text-[#D1D5DB] hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 hover:text-white'
                                }`}
                              >
                                {item}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={safePage === totalPages}
                            onClick={() => handlePageChange(safePage + 1)}
                            className="inline-flex h-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D11]/25 px-3 font-mono text-xs font-medium text-[#D1D5DB] backdrop-blur-xl transition-all hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/10 disabled:hover:bg-[#0B0D11]/25 disabled:hover:text-[#D1D5DB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
                          >
                            Next →
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (showAllPages) {
                            handlePageChange(1);
                          } else {
                            setShowAllPages(true);
                          }
                        }}
                        className="ml-1 inline-flex h-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D11]/25 px-3.5 font-mono text-xs font-medium text-[#9CA3AF] backdrop-blur-xl transition-all hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
                      >
                        {showAllPages
                          ? 'Back to Pages'
                          : `Show All (${remainingModels.length})`}
                      </button>
                    </nav>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="text-sm text-[#9CA3AF]">
                No verified free tools matched your search or filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveFilter('all');
                  setActiveAttributes(new Set());
                }}
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#10B981] transition-opacity hover:opacity-85"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </section>

        {/* Zero-Contradiction Spotlight Strip */}
        <div className="mt-16">
          <SponsorSlot spotlightTool={spotlightTool} />
        </div>
      </main>

      {/* REAL LIVE UTILIZATION TELEMETRY BAR (MISSION-CONTROL INSTRUMENT) */}
      <LiveTelemetryBar
        verifiedCount={dataset.models.length}
        visits={visits}
        launches={launches}
        lastChecked={dataset.lastChecked}
      />

      {/* WHISPER-QUIET HORIZON FOOTER */}
      <Footer
        lastChecked={dataset.lastChecked}
        onOpenDoc={(doc) => setActiveComplianceDoc(doc)}
      />

      {/* Full Tool Detail Modal (opens cleanly from any card) */}
      <ToolDetailModal
        model={modalModel}
        onClose={() => setModalModel(null)}
        onCopyText={handleCopyText}
        onShareCard={handleShareCard}
        onLaunch={(model) => {
          trackLaunch();
          showToast(`Opening ${model.name}...`);
        }}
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
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0D1016]/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
