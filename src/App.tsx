import {
  Check,
  ChevronDown,
  Code2,
  Cpu,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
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
  RadarDataset,
  RadarModel,
  ToolCategory,
} from './types/radar';
import {
  buildModelStatusSummary,
  buildRadarSummary,
  routeModels,
  synthesizeMadLibPrompt,
} from './utils/router';

const dataset = rawModelsData as RadarDataset;

const DOCK_DOMAINS: {
  id: DomainTriggerId;
  label: string;
  category: ToolCategory | null;
}[] = [
  { id: 'all', label: `Browse All (${dataset.models.length})`, category: null },
  { id: 'code', label: 'Code', category: 'Coding & Agents' },
  { id: 'open-source', label: 'Open Source', category: 'Open Source & Dev' },
  { id: 'visuals', label: 'Visuals', category: 'Image & Video' },
  { id: 'audio', label: 'Audio', category: 'Music & Audio' },
];

const QUICK_INTENT_NODES = [
  {
    id: 'intent-app',
    label: 'Build an App',
    toolId: 'freebuff',
    Icon: Code2,
  },
  {
    id: 'intent-local',
    label: 'Private Local AI',
    toolId: 'ollama',
    Icon: Cpu,
  },
  {
    id: 'intent-art',
    label: 'Generate Art',
    toolId: 'google-whisk-imagefx',
    Icon: ImageIcon,
  },
  {
    id: 'intent-song',
    label: 'Make a Song',
    toolId: 'riffusion',
    Icon: Music,
  },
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showRecipes, setShowRecipes] = useState(false);
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);

  const [selectedToolId, setSelectedToolId] = useState<string>(
    dataset.models[0]?.id || 'freebuff'
  );
  const [sonarPulse, setSonarPulse] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [editablePrompt, setEditablePrompt] = useState('');

  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [activeComplianceDoc, setActiveComplianceDoc] =
    useState<ComplianceDocId | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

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
    }, 420);
  };

  const scrollUpToStage = () => {
    window.requestAnimationFrame(() => {
      stageRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  // `/` focuses magnetic search input, `Esc` closes drawer/clears search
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
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeComplianceDoc, drawerOpen, query]);

  const activeCategory: ToolCategory | null = useMemo(() => {
    return DOCK_DOMAINS.find((d) => d.id === activeDomain)?.category ?? null;
  }, [activeDomain]);

  const searchRanked = useMemo(() => {
    return routeModels(dataset.models, query);
  }, [query]);

  // When searching, lock #1 match into the main Execution Card
  useEffect(() => {
    if (!query.trim() || searchRanked.length === 0) return;
    setSelectedToolId(searchRanked[0].model.id);
    setActivePreset(null);
    triggerSonarPulse();
  }, [query, searchRanked]);

  const drawerResults = useMemo(() => {
    return searchRanked.filter(({ model }) => {
      if (noSignupOnly && !model.noSignup) return false;
      if (activeCategory && model.category !== activeCategory) return false;
      return true;
    });
  }, [searchRanked, activeCategory, noSignupOnly]);

  const drawerFreeModels = useMemo(() => {
    return drawerResults
      .filter(({ model }) => model.status === 'green')
      .map(({ model }) => model);
  }, [drawerResults]);

  const drawerCappedModels = useMemo(() => {
    return drawerResults
      .filter(({ model }) => model.status === 'yellow')
      .map(({ model }) => model);
  }, [drawerResults]);

  const activeTool: RadarModel = useMemo(() => {
    return (
      dataset.models.find((m) => m.id === selectedToolId) ?? dataset.models[0]
    );
  }, [selectedToolId]);

  // Zero-redundancy spotlight: never duplicate the AI currently shown in the Execution Card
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

  // Sync editable Prompt Mad-Libs whenever active AI, query, or preset changes
  useEffect(() => {
    setEditablePrompt(synthesizeMadLibPrompt(activeTool, query, activePreset));
  }, [activeTool, query, activePreset]);

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleCommandSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      inputRef.current?.focus();
      return;
    }
    triggerSonarPulse();
    void handleCopyText(
      editablePrompt || activeTool.starterPrompt,
      `Prompt ready for ${activeTool.name}.`
    );
    consoleRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  const handleQuickIntent = (toolId: string) => {
    setQuery('');
    setActivePreset(null);
    setShowRecipes(false);
    setSelectedToolId(toolId);
    triggerSonarPulse();
  };

  const handleSelectFromDrawer = (model: RadarModel) => {
    setActivePreset(null);
    setSelectedToolId(model.id);
    triggerSonarPulse();
    scrollUpToStage();
  };

  const handleDockDomainClick = (domainId: DomainTriggerId) => {
    const isSame = drawerOpen && !showRecipes && activeDomain === domainId;
    if (isSame) {
      setDrawerOpen(false);
      return;
    }
    setShowRecipes(false);
    setActiveDomain(domainId);
    setDrawerOpen(true);
    triggerSonarPulse();
  };

  const handleDockRecipesClick = () => {
    if (drawerOpen && showRecipes) {
      setDrawerOpen(false);
      setShowRecipes(false);
      return;
    }
    setShowRecipes(true);
    setDrawerOpen(true);
    triggerSonarPulse();
  };

  const handleDockNoSignupClick = () => {
    const next = !noSignupOnly;
    setNoSignupOnly(next);
    setShowRecipes(false);
    setDrawerOpen(next || activeDomain !== 'all');
    triggerSonarPulse();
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

  const renderDrawerTile = (model: RadarModel) => {
    const isActive = activeTool.id === model.id;
    const isLiveFree = model.status === 'green';

    return (
      <button
        key={model.id}
        type="button"
        onClick={() => handleSelectFromDrawer(model)}
        className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
          isActive
            ? 'border-[#10B981]/60 bg-[#10B981]/[0.08]'
            : 'border-white/[0.08] bg-[#0B0D11]/70 hover:border-white/[0.18] hover:bg-white/[0.04]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isLiveFree ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
              }`}
              aria-hidden="true"
            />
            <span className="font-display text-sm font-semibold text-white sm:text-base">
              {model.name}
            </span>
          </div>

          <span
            className={`font-mono text-[10px] font-medium tabular-nums ${
              isLiveFree ? 'text-[#10B981]' : 'text-[#F59E0B]'
            }`}
          >
            {model.freeReality}
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
          {model.purpose}
        </p>
      </button>
    );
  };

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#0B0D11] text-white">
      {/* Subtle single-line Paywall Alert ticker */}
      <PaywallBanner
        alerts={dataset.paywallAlerts}
        activeIndex={alertIndex}
        onNext={() =>
          setAlertIndex((prev) => (prev + 1) % dataset.paywallAlerts.length)
        }
        onSelectTarget={(toolName) => {
          const matched = dataset.models.find((m) =>
            m.name.toLowerCase().includes(toolName.toLowerCase())
          );
          if (matched) {
            setQuery('');
            setSelectedToolId(matched.id);
            setActivePreset(null);
            triggerSonarPulse();
            scrollUpToStage();
          } else {
            setQuery(toolName);
          }
        }}
      />

      {/* Existing Brand Header */}
      <TopNav
        brandName={dataset.brandName}
        justShared={justShared}
        onShareStatus={handleShareRadar}
      />

      <main className="px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        {/* 1. THE LIVING SONAR STAGE */}
        <section
          ref={stageRef}
          aria-label="Obsidian Sonar Stage"
          className="relative mx-auto max-w-4xl"
        >
          {/* 3 Ultra-Thin Pure-CSS Concentric Radar Rings + Soft Emerald Core Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-44 -z-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <div
              className={`h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.12)_0%,transparent_65%)] transition-all duration-500 sm:h-[580px] sm:w-[580px] ${
                sonarPulse ? 'scale-110 opacity-100' : 'scale-100 opacity-80'
              }`}
            />
            <div
              className={`absolute h-[320px] w-[320px] rounded-full border transition-transform duration-500 sm:h-[380px] sm:w-[380px] ${
                sonarPulse
                  ? 'scale-105 border-[#10B981]/20'
                  : 'scale-100 border-white/[0.04]'
              }`}
            />
            <div
              className={`absolute h-[500px] w-[500px] rounded-full border transition-transform duration-500 sm:h-[560px] sm:w-[560px] ${
                sonarPulse
                  ? 'scale-[1.03] border-[#10B981]/15'
                  : 'scale-100 border-white/[0.04]'
              }`}
            />
            <div
              className={`absolute h-[680px] w-[680px] rounded-full border transition-transform duration-500 sm:h-[760px] sm:w-[760px] ${
                sonarPulse
                  ? 'scale-[1.02] border-[#10B981]/10'
                  : 'scale-100 border-white/[0.04]'
              }`}
            />
          </div>

          {/* Crisp Stage Headline */}
          <div className="relative z-10 text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-5xl sm:leading-[1.08]">
              Zero fake free trials. Only what&rsquo;s actually free.
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
              {dataset.tagline}
            </p>
          </div>

          {/* Optical Glass Command Lens + 4 Tactile Quick-Intent Nodes */}
          <form onSubmit={handleCommandSubmit} className="relative z-10 mt-7">
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11141B]/85 shadow-2xl backdrop-blur-2xl transition-colors focus-within:border-[#10B981]/60">
              <div className="flex items-center px-4 py-1.5">
                <Search
                  className="h-4 w-4 shrink-0 text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <label htmlFor="sonar-command-input" className="sr-only">
                  What do you want to build, write, or create for $0?
                </label>
                <input
                  ref={inputRef}
                  id="sonar-command-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What do you want to build, write, or create for $0?"
                  className="min-h-[50px] w-full min-w-0 bg-transparent px-3 text-sm text-white placeholder:text-[#9CA3AF]/65 focus:outline-none sm:text-base"
                />
                {query.trim() ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="hidden shrink-0 rounded border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF] sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              {/* 4 Tactile Quick-Intent Nodes */}
              <div className="grid grid-cols-2 gap-1.5 border-t border-white/[0.07] bg-white/[0.015] p-2 sm:grid-cols-4">
                {QUICK_INTENT_NODES.map((node) => {
                  const Icon = node.Icon;
                  const isLocked = !query.trim() && activeTool.id === node.toolId;

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => handleQuickIntent(node.toolId)}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                        isLocked
                          ? 'border-[#10B981]/50 bg-[#10B981]/15 text-white'
                          : 'border-white/[0.06] bg-[#0B0D11]/60 text-[#9CA3AF] hover:border-white/[0.16] hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isLocked ? 'text-[#10B981]' : 'text-[#9CA3AF]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">{node.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* 2. THE HOLOGRAPHIC EXECUTION CARD + PROMPT MAD-LIBS */}
          <div className="relative z-10 mt-6">
            <ExecutionConsole
              ref={consoleRef}
              model={activeTool}
              editablePrompt={editablePrompt}
              activePreset={activePreset}
              isLocking={sonarPulse}
              onChangePrompt={setEditablePrompt}
              onSelectPreset={(presetLabel) => {
                setActivePreset((prev) =>
                  prev === presetLabel ? null : presetLabel
                );
                triggerSonarPulse();
              }}
              onResetPrompt={() => {
                setActivePreset(null);
                setEditablePrompt(activeTool.starterPrompt);
              }}
              onCopyAndLaunch={handleCopyAndLaunch}
              onCopyText={handleCopyText}
              onShareCard={handleShareCard}
            />
          </div>

          {/* 3. THE FLOATING "NEXUS DOCK" & EXPANDABLE RADAR DRAWER */}
          <div className="relative z-10 mt-6">
            <nav
              aria-label="Nexus tool drawer triggers"
              className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#11141B]/85 p-2 shadow-xl backdrop-blur-2xl"
            >
              {DOCK_DOMAINS.map((domain) => {
                const isActive =
                  drawerOpen && !showRecipes && activeDomain === domain.id;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => handleDockDomainClick(domain.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isActive
                        ? 'bg-white text-[#0B0D11] font-semibold'
                        : 'text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span>{domain.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-expanded={drawerOpen && showRecipes}
                onClick={handleDockRecipesClick}
                className={`inline-flex min-h-[38px] items-center rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  drawerOpen && showRecipes
                    ? 'bg-[#10B981] text-[#0B0D11] font-semibold'
                    : 'text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                ⚡ $0 Recipes
              </button>

              <button
                type="button"
                aria-pressed={noSignupOnly}
                onClick={handleDockNoSignupClick}
                className={`inline-flex min-h-[38px] items-center rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                  noSignupOnly
                    ? 'border-[#10B981]/60 bg-[#10B981]/15 text-[#10B981]'
                    : 'border-white/[0.08] text-[#9CA3AF] hover:border-white/[0.16] hover:text-white'
                }`}
              >
                No Sign-Up
              </button>
            </nav>

            {/* Expandable Inline Glass Drawer */}
            {drawerOpen && (
              <div className="mt-4 rounded-3xl border border-white/[0.08] bg-[#11141B]/85 p-5 shadow-2xl backdrop-blur-2xl sm:p-6">
                {showRecipes ? (
                  <div>
                    <div className="mb-4 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          setShowRecipes(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:text-white"
                      >
                        <ChevronDown
                          className="h-3.5 w-3.5 rotate-180"
                          aria-hidden="true"
                        />
                        <span>Close Drawer</span>
                      </button>
                    </div>
                    <RecipesGrid onCopyPrompt={handleCopyText} />
                  </div>
                ) : (
                  <div>
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-white">
                          {activeCategory || 'All Verified AIs'}
                        </span>
                        {noSignupOnly && (
                          <span className="text-[#10B981]">· No Sign-Up</span>
                        )}
                        <span className="text-[#9CA3AF]">
                          · {drawerResults.length} ready
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-[#9CA3AF] transition-colors hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Close</span>
                      </button>
                    </div>

                    {drawerResults.length > 0 ? (
                      <div className="space-y-7">
                        {drawerFreeModels.length > 0 && (
                          <div>
                            <div className="mb-3 flex items-center justify-between">
                              <h3 className="font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
                                100% Free &amp; Open Source
                              </h3>
                              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                                {drawerFreeModels.length}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {drawerFreeModels.map((model) =>
                                renderDrawerTile(model)
                              )}
                            </div>
                          </div>
                        )}

                        {drawerCappedModels.length > 0 && (
                          <div>
                            <div className="mb-3 flex items-center justify-between">
                              <h3 className="font-mono text-[11px] font-semibold tracking-wider text-[#F59E0B] uppercase">
                                Capped Free Tiers
                              </h3>
                              <span className="font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                                {drawerCappedModels.length}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {drawerCappedModels.map((model) =>
                                renderDrawerTile(model)
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-10 text-center">
                        <p className="text-sm text-[#9CA3AF]">
                          No verified free AIs matched this filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setActiveDomain('all');
                            setNoSignupOnly(false);
                          }}
                          className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reset Filters</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 4. ZERO-REDUNDANCY SPOTLIGHT */}
        <div className="mt-8">
          <SponsorSlot spotlightTool={spotlightTool} />
        </div>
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
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#11141B]/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-xl"
        >
          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
