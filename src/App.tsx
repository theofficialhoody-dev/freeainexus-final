import { ArrowUpRight, Check, RotateCcw, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { GhostMascot } from './components/BrandLogo';
import { ComplianceDocId, ComplianceModal } from './components/ComplianceModal';
import { ExecutionConsole } from './components/ExecutionConsole';
import { Footer } from './components/Footer';
import { RecipesGrid } from './components/RecipesGrid';
import { SponsorSlot } from './components/SponsorSlot';
import { TopNav } from './components/TopNav';
import rawModelsData from './data/models.json';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import { PromptContextChip, RadarDataset, RadarModel } from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  getSetupBadge,
  getUseCaseTag,
  isWebReady,
  routeModels,
  synthesizeHorizonPrompt,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

interface HorizonIntent {
  label: string;
  toolId: string;
}

const HORIZON_INTENTS: HorizonIntent[] = [
  { label: 'Build an App', toolId: 'freebuff' },
  { label: 'Run Local AI', toolId: 'ollama' },
  { label: 'Generate Art', toolId: 'google-whisk-imagefx' },
  { label: 'Make a Song', toolId: 'riffusion' },
];

type IndexFilterId =
  | 'all'
  | 'beginner-friendly'
  | 'just-added'
  | 'ai-agents'
  | '100-free'
  | 'open-source'
  | 'visuals'
  | 'audio'
  | 'recipes';

const INDEX_FILTERS: { id: IndexFilterId; label: string }[] = [
  { id: 'all', label: `All (${dataset.models.length})` },
  { id: 'beginner-friendly', label: 'Beginner Friendly' },
  { id: 'just-added', label: 'Just Added' },
  { id: 'ai-agents', label: 'AI Agents' },
  { id: '100-free', label: '100% Free Only' },
  { id: 'open-source', label: 'Open Source' },
  { id: 'visuals', label: 'Visuals' },
  { id: 'audio', label: 'Audio' },
  { id: 'recipes', label: '⚡ $0 Recipes' },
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

function getTwoWordSpecTag(model: RadarModel): string {
  if (model.noSignup) return 'NO SIGN-UP';
  const reality = model.freeReality.toUpperCase();
  if (reality.includes('LOCAL')) return 'LOCAL AI';
  if (reality.includes('SELF-HOSTED')) return 'SELF HOSTED';
  if (reality.includes('DAY')) return 'DAILY CAP';
  if (reality.includes('WK')) return 'WEEKLY CAP';
  if (reality.includes('MO')) return 'MONTHLY CAP';
  if (reality.includes('4 HRS')) return 'RATE CAP';
  if (reality.includes('OPEN SOURCE')) return 'OPEN SOURCE';
  if (reality.includes('NO CARD')) return 'NO CARD';
  return model.status === 'green' ? '100% FREE' : 'FREE TIER';
}

export default function App() {
  const [query, setQuery] = useState('');
  const [intentIndex, setIntentIndex] = useState(0);
  const [activeFilter, setActiveFilter] = useState<IndexFilterId>('all');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);

  const [selectedToolId, setSelectedToolId] = useState<string>(
    HORIZON_INTENTS[0].toolId
  );
  const [sonarPulse, setSonarPulse] = useState(false);
  const [sonarShockwave, setSonarShockwave] = useState(false);
  const [conduitNonce, setConduitNonce] = useState(0);
  const [ghostHopping, setGhostHopping] = useState(false);
  const [activePreset, setActivePreset] = useState<PromptContextChip | null>(
    null
  );
  const [editablePrompt, setEditablePrompt] = useState<string>(
    () =>
      dataset.models.find((m) => m.id === HORIZON_INTENTS[0].toolId)
        ?.starterPrompt ||
      dataset.models[0]?.starterPrompt ||
      ''
  );

  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeComplianceDoc, setActiveComplianceDoc] =
    useState<ComplianceDocId | null>(null);

  const { visits, launches, trackLaunch } = useLiveMetrics();

  const [knownIds, setKnownIds] = useState<Set<string>>(() => new Set<string>());
  const [hasLoadedKnown, setHasLoadedKnown] = useState(false);
  const [spotlightCopied, setSpotlightCopied] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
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

      if (e.key === 'Escape' && !activeComplianceDoc) {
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
  }, [activeComplianceDoc, query]);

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

  // Auto-lock #1 match into the Living-Token Chamber when typing a goal
  useEffect(() => {
    if (!query.trim() || searchRanked.length === 0) return;
    const matchedModel = searchRanked[0].model;
    setSelectedToolId(matchedModel.id);
    setActivePreset(null);
    setEditablePrompt(matchedModel.starterPrompt);
    triggerSonarPulse();
  }, [query, searchRanked]);

  const latestAdditions = useMemo(() => {
    if (!hasLoadedKnown) return dataset.models.slice(-3);
    if (knownIds.size === 0) return dataset.models.slice(-3);
    const fresh = dataset.models.filter((m) => !knownIds.has(m.id));
    if (fresh.length === 0) return dataset.models.slice(-3);
    return fresh.slice(0, 3);
  }, [knownIds, hasLoadedKnown]);

  const indexedModels = useMemo(() => {
    return searchRanked
      .filter(({ model }) => {
        if (noSignupOnly && !model.noSignup) return false;
        if (activeFilter === 'beginner-friendly' && !isWebReady(model))
          return false;
        if (activeFilter === 'just-added' && !latestAdditions.some((m) => m.id === model.id))
          return false;
        if (activeFilter === 'ai-agents' && model.category !== 'Coding & Agents')
          return false;
        if (activeFilter === '100-free' && model.status !== 'green')
          return false;
        if (
          activeFilter === 'open-source' &&
          model.category !== 'Open Source & Dev'
        )
          return false;
        if (activeFilter === 'visuals' && model.category !== 'Image & Video')
          return false;
        if (activeFilter === 'audio' && model.category !== 'Music & Audio')
          return false;
        return true;
      })
      .map(({ model }) => model);
  }, [searchRanked, activeFilter, noSignupOnly, latestAdditions]);

  const activeTool: RadarModel = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === selectedToolId) ?? dataset.models[0]
    );
  }, [selectedToolId]);

  const spotlightMatch: RadarModel = useMemo(() => {
    if (query.trim() && searchRanked.length > 0) return searchRanked[0].model;
    return activeTool;
  }, [query, searchRanked, activeTool]);

  // Zero-contradiction spotlight: never show the same AI active in ExecutionConsole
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

  // Always reset prompt immediately to activeTool.starterPrompt whenever activeTool changes
  useEffect(() => {
    setActivePreset(null);
    setEditablePrompt(activeTool.starterPrompt);
  }, [activeTool.id, activeTool.starterPrompt]);

  const activeIntent = HORIZON_INTENTS[intentIndex];

  const activateTool = (model: RadarModel) => {
    setSelectedToolId(model.id);
    setActivePreset(null);
    setEditablePrompt(model.starterPrompt);
    triggerSonarPulse();
  };

  const handleCycleIntent = () => {
    const nextIdx = (intentIndex + 1) % HORIZON_INTENTS.length;
    const nextIntent = HORIZON_INTENTS[nextIdx];
    const targetModel =
      dataset.models.find((m) => m.id === nextIntent.toolId) ?? dataset.models[0];

    setIntentIndex(nextIdx);
    setQuery('');
    activateTool(targetModel);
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

  const handleSelectRow = (model: RadarModel) => {
    activateTool(model);
    triggerOpticalConduitPulse();
    scrollToLens();
  };

  const handleOpenToolDetails = (model: RadarModel) => {
    activateTool(model);
    triggerOpticalConduitPulse();
    scrollToLens();
  };

  const handleSpotlightCopy = async () => {
    const text = synthesizeHorizonPrompt(spotlightMatch, query, null);
    await copyToClipboard(text);
    setSpotlightCopied(true);
    window.setTimeout(() => setSpotlightCopied(false), 1800);
    showToast('Copied. Ready to paste.');
  };

  const handleCopyAndLaunch = (model: RadarModel) => {
    const textToCopy = editablePrompt.trim() || model.starterPrompt;
    void copyToClipboard(textToCopy);
    trackLaunch();
    showToast(`Prompt copied — launching ${model.name}...`);
  };

  const handleShareRadar = async () => {
    const categoryScope =
      activeFilter === 'ai-agents'
        ? 'Coding & Agents'
        : activeFilter === 'open-source'
          ? 'Open Source & Dev'
          : activeFilter === 'visuals'
            ? 'Image & Video'
            : activeFilter === 'audio'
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

  return (
    <div
      id="top"
      className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#080A0E] to-[#0B0D11] text-white"
    >
      {/* Centered Symmetrical Background Radar Field + Shockwave Conduit */}
      <AmbientRadarField
        models={dataset.models}
        pulse={sonarPulse}
        sonarShockwave={sonarShockwave}
        shockwaveNonce={conduitNonce}
      />

      {/* 1. FRAMELESS CORNER TELEMETRY WITH LIQUIDGLASS TELEMETRY PILL */}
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

      <main className="relative z-10 px-4 pb-12 pt-14 sm:px-6 sm:pt-16">
        {/* 2. GHOST-TO-RADAR OPTICAL CONDUIT HERO */}
        <section
          aria-label="Interactive Ghost Mascot goal selector"
          className="mx-auto max-w-5xl text-center"
        >
          <p className="mb-5 inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981] sm:text-xs">
            Verified 100% Free AI Tools, Coding Agents &amp; Open-Source
          </p>

          <h1 className="font-display text-[clamp(1.9rem,4.2vw,3.4rem)] font-bold leading-[1.25] tracking-tight text-white text-center">
            <span>I want to </span>

            <button
              type="button"
              onClick={handleCycleIntent}
              aria-label={`Current goal: ${activeIntent.label}. Tap me to cycle goals.`}
              className="group relative inline-flex cursor-pointer items-center gap-3 align-middle focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded-lg"
            >
              <span className="relative inline-flex shrink-0 items-center justify-center">
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] font-medium tracking-wider text-[#10B981] uppercase whitespace-nowrap animate-pulse">
                  TAP ME ↻
                </span>
                {ghostHopping && (
                  <span
                    key={`ripple-${conduitNonce}`}
                    aria-hidden="true"
                    className="ghost-ripple-emit pointer-events-none absolute inset-0 rounded-full border border-[#10B981]"
                  />
                )}
                <GhostMascot
                  key={`ghost-${conduitNonce}`}
                  size={48}
                  hopping={ghostHopping}
                />
              </span>

              <span className="border-b-2 border-[#10B981]/40 pb-0.5 text-[#10B981] transition-all group-hover:border-[#10B981]">
                {activeIntent.label}
              </span>
            </button>

            <span> for $0.</span>
          </h1>

          {/* Frameless Bottom-Bordered Custom Goal Input */}
          <form
            onSubmit={handleInlineSubmit}
            className="mx-auto mt-7 max-w-xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.14] pb-2.5 transition-colors focus-within:border-[#10B981]">
              <Search
                className="h-4 w-4 shrink-0 text-[#9CA3AF]/70"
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
                placeholder="Or type any goal directly..."
                className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-[#9CA3AF]/60 focus:outline-none sm:text-base"
              />
              {query.trim() ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear goal"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] transition-colors hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden shrink-0 font-mono text-[11px] text-[#9CA3AF]/60 sm:inline-block">
                  /
                </kbd>
              )}
            </div>
          </form>

          {/* 1-Click Goal Match Spotlight */}
          <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-[#10B981]/30 bg-[#0D1016]/80 p-4 text-left backdrop-blur-xl">
            <p className="font-mono text-[10px] tracking-widest text-[#10B981] uppercase">
              Best $0 Match for Your Goal
            </p>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-white">
              {spotlightMatch.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs text-[#9CA3AF]">
              {spotlightMatch.purpose}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSpotlightCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#10B981] transition-colors hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                {spotlightCopied ? 'Copied!' : 'Copy Starter Prompt'}
              </button>
              <a
                href={spotlightMatch.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  trackLaunch();
                  showToast(`Launching ${spotlightMatch.name}...`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0B0D11] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                Open Free Tool ↗
              </a>
            </div>
          </div>
        </section>

        {/* 3. SPATIAL LIVING-TOKEN PROMPT CHAMBER */}
        <div className="mt-10 sm:mt-12">
          <ExecutionConsole
            ref={lensRef}
            model={activeTool}
            editablePrompt={editablePrompt}
            activePreset={activePreset}
            isLocking={sonarPulse || sonarShockwave}
            onChangePrompt={setEditablePrompt}
            onSelectPreset={handleSelectPreset}
            onResetPrompt={() => {
              setActivePreset(null);
              setEditablePrompt(activeTool.starterPrompt);
            }}
            onCopyAndLaunch={handleCopyAndLaunch}
            onCopyText={handleCopyText}
            onShareCard={handleShareCard}
          />
        </div>

        {/* 4. SWISS-GRID ARCHITECTURAL BLUEPRINT INDEX */}
        <section
          aria-label="Verified free AI architectural index"
          className="mx-auto mt-14 max-w-6xl"
        >
          {/* Radar Pulse — Just Added strip for returning visitors */}
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#10B981]/20 bg-[#10B981]/[0.04] px-3.5 py-2.5">
            <span className="font-mono text-[10.5px] font-semibold tracking-widest text-[#10B981] uppercase">
              Radar Pulse · Latest Additions
            </span>
            <span className="text-[#9CA3AF]/40">·</span>
            {latestAdditions.slice(0, 3).map((model) => (
              <button
                key={model.id}
                type="button"
                onClick={() => handleOpenToolDetails(model)}
                className="inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#10B981] transition-colors hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                {model.name}
              </button>
            ))}
          </div>

          {/* Whisper-Quiet Filter Triggers */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-3.5">
            <nav
              aria-label="Filter verified free AI directory"
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              {INDEX_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`relative pb-1 font-mono text-xs transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isActive
                        ? 'font-semibold text-white after:absolute after:inset-x-0 after:-bottom-[15px] after:h-[2px] after:bg-[#10B981]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={noSignupOnly}
                onClick={() => {
                  setNoSignupOnly((prev) => !prev);
                  if (activeFilter === 'recipes') {
                    setActiveFilter('all');
                  }
                }}
                className={`relative inline-flex items-center gap-1.5 pb-1 font-mono text-xs transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  noSignupOnly && activeFilter !== 'recipes'
                    ? 'font-semibold text-[#10B981] after:absolute after:inset-x-0 after:-bottom-[15px] after:h-[2px] after:bg-[#10B981]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    noSignupOnly ? 'bg-[#10B981]' : 'bg-white/25'
                  }`}
                />
                <span>No Sign-Up</span>
              </button>
            </nav>

            {activeFilter !== 'recipes' && (
              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]/75">
                {indexedModels.length} READY
              </span>
            )}
          </div>

          {activeFilter === 'recipes' ? (
            <div className="mt-2">
              <RecipesGrid
                onCopyPrompt={handleCopyText}
                onLaunchRecipeStep={trackLaunch}
              />
            </div>
          ) : indexedModels.length > 0 ? (
            <div className="mt-6">
              {(() => {
                const flagships = indexedModels.slice(0, 3);
                const remaining = indexedModels.slice(3);

                return (
                  <>
                    {/* Top Tier — 3 Asymmetric Flagship Engines */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      {flagships.map((model, idx) => {
                        const isActive = activeTool.id === model.id;
                        const isLiveFree = model.status === 'green';
                        const isLead = idx === 0;
                        const colSpanClass =
                          flagships.length === 1
                            ? 'lg:col-span-12'
                            : flagships.length === 2
                              ? 'lg:col-span-6'
                              : isLead
                                ? 'lg:col-span-6'
                                : 'lg:col-span-3';
                        const launchUrl = model.affiliateUrl || model.url;
                        const rankLabel = String(idx + 1).padStart(2, '0');

                        return (
                          <div
                            key={model.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleSelectRow(model)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSelectRow(model);
                              }
                            }}
                            className={`group flex h-full cursor-pointer flex-col justify-between gap-4 rounded-2xl border bg-[#0D1016]/80 p-6 backdrop-blur-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${colSpanClass} ${
                              isActive
                                ? 'border-[#10B981]/60 shadow-[0_0_32px_-10px_rgba(16,185,129,0.35)]'
                                : 'border-white/10 hover:border-[#10B981]/60'
                            }`}
                          >
                            <div>
                              {/* Top Header + 1-Tap Direct Fire CTA */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-wider uppercase">
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${
                                      isLiveFree ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="text-[#9CA3AF]/70 tabular-nums">
                                    {rankLabel}
                                  </span>
                                  <span
                                    className={
                                      isLiveFree ? 'text-[#10B981]' : 'text-[#F59E0B]'
                                    }
                                  >
                                    {getTwoWordSpecTag(model)}
                                  </span>
                                </div>

                                <a
                                  href={launchUrl}
                                  target="_blank"
                                  rel={
                                    model.affiliateUrl
                                      ? 'noopener noreferrer sponsored'
                                      : 'noopener noreferrer'
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void copyToClipboard(model.starterPrompt);
                                    trackLaunch();
                                    showToast(
                                      `Prompt copied — launching ${model.name}...`
                                    );
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#10B981] transition-colors hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
                                >
                                  <span>Copy &amp; Launch</span>
                                  <ArrowUpRight
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                </a>
                              </div>

                              {/* Tool Name + Purpose */}
                              <h3
                                className={`mt-3 font-display font-bold tracking-tight transition-colors ${
                                  isLead ? 'text-xl sm:text-2xl' : 'text-lg'
                                } ${
                                  isActive
                                    ? 'text-[#10B981]'
                                    : 'text-white group-hover:text-[#10B981]'
                                }`}
                              >
                                {model.name}
                              </h3>
                              <p className="mt-1.5 line-clamp-2 text-xs text-[#9CA3AF]">
                                {model.purpose}
                              </p>
                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-[#9CA3AF]">
                                  {getUseCaseTag(model)}
                                </span>
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                                    isWebReady(model)
                                      ? 'border-[#10B981]/30 bg-[#10B981]/[0.07] text-[#10B981]'
                                      : 'border-white/10 bg-white/[0.04] text-[#9CA3AF]'
                                  }`}
                                >
                                  {getSetupBadge(model)}
                                </span>
                              </div>
                            </div>

                            {/* Live Monospace Starter-Prompt Preview */}
                            <div className="rounded-xl border border-white/[0.07] bg-[#06080B]/85 px-3.5 py-2.5">
                              <p className="mb-1 font-mono text-[9.5px] tracking-widest text-[#9CA3AF]/60 uppercase">
                                Starter Prompt
                              </p>
                              <p className="font-mono text-xs leading-relaxed text-white/85 whitespace-pre-wrap break-words">
                                {model.starterPrompt}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Lower Tier — Compact Mission Control Telemetry Tiles */}
                    {remaining.length > 0 && (
                      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {remaining.map((model) => {
                          const isActive = activeTool.id === model.id;
                          const isLiveFree = model.status === 'green';
                          const launchUrl = model.affiliateUrl || model.url;

                          return (
                            <div
                              key={model.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleSelectRow(model)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleSelectRow(model);
                                }
                              }}
                              className={`group flex h-full cursor-pointer items-center justify-between gap-3 rounded-xl border bg-[#0B0E14]/70 p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                                isActive
                                  ? 'border-[#10B981]/60 bg-[#10B981]/[0.06]'
                                  : 'border-white/10 hover:border-white/20'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    isLiveFree
                                      ? 'bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.65)]'
                                      : 'bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                                  }`}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <div
                                    className={`font-display text-sm font-semibold leading-snug tracking-tight transition-colors break-words ${
                                      isActive
                                        ? 'text-[#10B981]'
                                        : 'text-white group-hover:text-[#10B981]'
                                    }`}
                                  >
                                    {model.name}
                                  </div>
                                  <div className="mt-0.5 font-mono text-[10px] tracking-wider text-[#9CA3AF]/80 uppercase">
                                    {getTwoWordSpecTag(model)}
                                  </div>
                                  <p className="mt-1 line-clamp-2 text-xs text-[#9CA3AF]">
                                    {model.purpose}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                    <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#9CA3AF]">
                                      {getUseCaseTag(model)}
                                    </span>
                                    <span
                                      className={`inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                                        isWebReady(model)
                                          ? 'border-[#10B981]/30 bg-[#10B981]/[0.07] text-[#10B981]'
                                          : 'border-white/10 bg-white/[0.04] text-[#9CA3AF]'
                                      }`}
                                    >
                                      {getSetupBadge(model)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <a
                                href={launchUrl}
                                target="_blank"
                                rel={
                                  model.affiliateUrl
                                    ? 'noopener noreferrer sponsored'
                                    : 'noopener noreferrer'
                                }
                                aria-label={`Quick launch ${model.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void copyToClipboard(model.starterPrompt);
                                  trackLaunch();
                                  showToast(
                                    `Prompt copied — launching ${model.name}...`
                                  );
                                }}
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9CA3AF] opacity-70 transition-all hover:border-[#10B981]/50 hover:text-[#10B981] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                              >
                                <ArrowUpRight
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm text-[#9CA3AF]">
                No verified free AIs matched this filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveFilter('all');
                  setNoSignupOnly(false);
                }}
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#10B981] transition-opacity hover:opacity-85"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </section>

        {/* 5. ZERO-CONTRADICTION SPOTLIGHT STRIP */}
        <div className="mt-14">
          <SponsorSlot spotlightTool={spotlightTool} />
        </div>
      </main>

      {/* REAL LIVE UTILIZATION TELEMETRY BAR (ARCHITECTURAL HORIZON CHASSIS) */}
      <section
        aria-label="Live freeainexus utilization telemetry"
        className="px-4 sm:px-6"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] py-3.5 font-mono text-[11px] tabular-nums tracking-wider text-[#9CA3AF]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                aria-hidden="true"
              />
              <span className="font-semibold text-white">
                {dataset.models.length.toLocaleString()}
              </span>
              <span>VERIFIED TOOLS</span>
            </span>

            <span
              aria-hidden="true"
              className="h-3.5 w-px bg-white/[0.1]"
            />

            <span className="inline-flex items-center gap-2">
              <span className="font-semibold text-white">
                {visits && visits > 0 ? visits.toLocaleString() : '140+'}
              </span>
              <span>BUILDERS ROUTED</span>
            </span>

            {launches && launches > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-px bg-white/[0.1]"
                />

                <span className="inline-flex items-center gap-2">
                  <span className="font-semibold text-white">
                    {launches.toLocaleString()}
                  </span>
                  <span>PROMPTS LAUNCHED</span>
                </span>
              </>
            )}

            <span
              aria-hidden="true"
              className="h-3.5 w-px bg-white/[0.1]"
            />

            <span className="inline-flex items-center gap-2">
              <span className="font-semibold text-white">6H</span>
              <span>SCAN CYCLE</span>
            </span>
          </div>

          <span className="text-[10px] tracking-widest text-[#9CA3AF]/60 uppercase">
            LIVE TELEMETRY
          </span>
        </div>
      </section>

      {/* WHISPER-QUIET HORIZON FOOTER */}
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
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#0D1016]/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
