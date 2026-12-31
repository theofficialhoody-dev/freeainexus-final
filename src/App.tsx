import { Check, Copy, Lock, Search, X, Zap } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { GhostMascot } from './components/BrandLogo';
import { Footer } from './components/Footer';
import { LiveTelemetryBar } from './components/LiveTelemetryBar';
import { ToolCard } from './components/ToolCard';
import { TopNav } from './components/TopNav';
import { getGuideBySlug } from './data/guides';
import {
  HumanGoal,
  HumanGoalStep,
  SHUFFLE_WORKFLOWS,
  shuffleGoals,
} from './data/humanGoals';
import rawModelsData from './data/models.json';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { GuideDetail } from './pages/GuideDetail';
import { GuidesHub } from './pages/GuidesHub';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { ToolDetail } from './pages/ToolDetail';
import { RadarDataset, RadarModel } from './types/radar';
import { AppLink, navigateTo, normalizePathname } from './utils/navigation';
import { buildRadarSummary, isWebReady, routeModels } from './utils/router';
import {
  applyDocumentMeta,
  getRouteMeta,
  getToolBySlug,
  getToolSlug,
} from './utils/seo';

type ShuffleWorkflow = HumanGoal & { steps: HumanGoalStep[] };

const dataset = rawModelsData as RadarDataset;

const ITEMS_PER_PAGE = 12;

const INTENT_PILLS = [
  'Summarize a PDF',
  'Make an Image',
  'Write Code',
  'Private Chat',
] as const;

type CategoryFilterId =
  | 'all'
  | 'beginner'
  | 'write'
  | 'code'
  | 'images'
  | 'audio';

const CATEGORY_FILTERS: { id: CategoryFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'write', label: 'Write' },
  { id: 'code', label: 'Code' },
  { id: 'images', label: 'Images' },
  { id: 'audio', label: 'Audio' },
];

const DEFAULT_PRIORITY_IDS = [
  'notebooklm',
  'duck-ai',
  'deepseek-chat',
  'perplexity-free',
  'ideogram-free',
  'google-ai-studio',
  'google-gemini-web',
  'kontiki',
  'claude-free',
  'chatgpt-free',
  'microsoft-designer',
  'google-whisk-imagefx',
  'freebuff',
  'cline-openrouter-free',
];

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatAuditDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return isoDate;
  return `${MONTH_NAMES[monthIdx]} ${day}, ${year}`;
}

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

  if (start > 2) items.push('ellipsis');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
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

interface AppProps {
  initialPath?: string;
}

export default function App({ initialPath }: AppProps) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (initialPath) return normalizePathname(initialPath);
    if (typeof window !== 'undefined') {
      return normalizePathname(window.location.pathname);
    }
    return '/';
  });

  const [query, setQuery] = useState('');
  const [activeWorkflow, setActiveWorkflow] = useState<ShuffleWorkflow | null>(
    null
  );
  const [copiedWorkflowPrompt, setCopiedWorkflowPrompt] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [runsLocallyOnly, setRunsLocallyOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllPages, setShowAllPages] = useState(false);
  const [alertIndex, setAlertIndex] = useState(0);
  const [sonarPulse, setSonarPulse] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [mascotCelebrating, setMascotCelebrating] = useState(false);
  const [mascotNonce, setMascotNonce] = useState(0);
  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const { visits, launches, trackLaunch } = useLiveMetrics();

  const inputRef = useRef<HTMLInputElement>(null);
  const directoryGridRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const mascotTimerRef = useRef<number | null>(null);
  const workflowDeckRef = useRef<ShuffleWorkflow[]>(SHUFFLE_WORKFLOWS);
  const workflowIdxRef = useRef<number>(-1);
  const deckInitializedRef = useRef<boolean>(false);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    applyDocumentMeta(getRouteMeta(currentPath, dataset.models));
  }, [currentPath]);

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

  const triggerMascotCelebrate = () => {
    setMascotNonce((prev) => prev + 1);
    setMascotCelebrating(true);
    if (mascotTimerRef.current) {
      window.clearTimeout(mascotTimerRef.current);
    }
    mascotTimerRef.current = window.setTimeout(() => {
      setMascotCelebrating(false);
    }, 720);
  };

  // `/` focuses search bar on homepage, `Esc` blurs or clears
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (e.key === '/' && !isTyping && currentPath === '/') {
        e.preventDefault();
        inputRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (isTyping) {
          (document.activeElement as HTMLElement)?.blur();
        }
        if (activeWorkflow || query.trim()) {
          setActiveWorkflow(null);
          setQuery('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPath, query, activeWorkflow]);

  useEffect(() => {
    setCurrentPage(1);
    setShowAllPages(false);
  }, [query, activeWorkflow, activeCategory, noSignupOnly, runsLocallyOnly]);

  const workflowStepModels = useMemo(() => {
    if (!activeWorkflow) return [];
    return activeWorkflow.steps
      .map((step) => {
        const model = dataset.models.find((m) => m.id === step.toolId);
        return model ? { step, model } : null;
      })
      .filter((entry): entry is { step: HumanGoalStep; model: RadarModel } =>
        Boolean(entry)
      );
  }, [activeWorkflow]);

  const searchRanked = useMemo(() => {
    return routeModels(dataset.models, activeWorkflow ? '' : query);
  }, [query, activeWorkflow]);

  const filteredModels = useMemo(() => {
    const baseModels = activeWorkflow
      ? workflowStepModels.map((entry) => entry.model)
      : searchRanked.map(({ model }) => model);

    const filtered = baseModels.filter((model) => {
      if (activeCategory === 'beginner' && model.isBeginnerPick !== true) {
        return false;
      }
      if (
        activeCategory === 'write' &&
        model.category !== 'Chat & Research'
      ) {
        return false;
      }
      if (
        activeCategory === 'code' &&
        model.category !== 'Coding & Agents'
      ) {
        return false;
      }
      if (
        activeCategory === 'images' &&
        model.category !== 'Image & Video'
      ) {
        return false;
      }
      if (
        activeCategory === 'audio' &&
        model.category !== 'Music & Audio'
      ) {
        return false;
      }
      if (noSignupOnly && model.noSignup !== true) {
        return false;
      }
      if (runsLocallyOnly && model.runsLocally !== true) {
        return false;
      }
      return true;
    });

    if (
      !activeWorkflow &&
      (activeCategory === 'all' || activeCategory === 'beginner') &&
      !noSignupOnly &&
      !runsLocallyOnly &&
      !query.trim()
    ) {
      return [...filtered].sort((a, b) => {
        const ai = DEFAULT_PRIORITY_IDS.indexOf(a.id);
        const bi = DEFAULT_PRIORITY_IDS.indexOf(b.id);
        if (ai !== -1 || bi !== -1) {
          return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
        }
        const aWeb = isWebReady(a) ? 0 : 1;
        const bWeb = isWebReady(b) ? 0 : 1;
        return aWeb - bWeb;
      });
    }

    return filtered;
  }, [
    activeWorkflow,
    workflowStepModels,
    searchRanked,
    activeCategory,
    noSignupOnly,
    runsLocallyOnly,
    query,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredModels.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleModels = showAllPages
    ? filteredModels
    : filteredModels.slice(
        (safePage - 1) * ITEMS_PER_PAGE,
        safePage * ITEMS_PER_PAGE
      );
  const paginationItems = getPaginationItems(safePage, totalPages);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    Boolean(activeWorkflow) ||
    activeCategory !== 'all' ||
    noSignupOnly ||
    runsLocallyOnly;

  const resetAllFilters = () => {
    setActiveWorkflow(null);
    setCopiedWorkflowPrompt(false);
    setQuery('');
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
  };

  const handleClearSearch = () => {
    setActiveWorkflow(null);
    setCopiedWorkflowPrompt(false);
    setQuery('');
    inputRef.current?.focus();
  };

  const handleShuffleWorkflow = () => {
    const lastId = activeWorkflow?.id;
    if (!deckInitializedRef.current) {
      workflowDeckRef.current = shuffleGoals(
        SHUFFLE_WORKFLOWS,
        lastId
      ) as ShuffleWorkflow[];
      workflowIdxRef.current = 0;
      deckInitializedRef.current = true;
    } else {
      workflowIdxRef.current += 1;
      if (workflowIdxRef.current >= workflowDeckRef.current.length) {
        workflowDeckRef.current = shuffleGoals(
          SHUFFLE_WORKFLOWS,
          lastId
        ) as ShuffleWorkflow[];
        workflowIdxRef.current = 0;
      }
    }

    let next = workflowDeckRef.current[workflowIdxRef.current];
    if (lastId && next.id === lastId && workflowDeckRef.current.length > 1) {
      const altIdx = (workflowIdxRef.current + 1) % workflowDeckRef.current.length;
      next = workflowDeckRef.current[altIdx];
      workflowIdxRef.current = altIdx;
    }

    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setCopiedWorkflowPrompt(false);
    setActiveWorkflow(next);
    setQuery(next.label);
    triggerSonarPulse();
    triggerMascotCelebrate();
  };

  const handleCopyWorkflowPrompt = async () => {
    if (!activeWorkflow) return;
    await copyToClipboard(activeWorkflow.starterPrompt);
    setCopiedWorkflowPrompt(true);
    triggerMascotCelebrate();
    showToast(`Starter prompt copied for "${activeWorkflow.label}".`);
    window.setTimeout(() => setCopiedWorkflowPrompt(false), 1800);
  };

  const handleIntentSelect = (intent: string) => {
    setActiveWorkflow(null);
    setCopiedWorkflowPrompt(false);
    if (query.trim().toLowerCase() === intent.toLowerCase()) {
      setQuery('');
      return;
    }
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setQuery(intent);
    triggerSonarPulse();
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerSonarPulse();
    window.requestAnimationFrame(() => {
      directoryGridRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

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

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleLaunchTool = (model: RadarModel) => {
    trackLaunch();
    showToast(`Opening ${model.name}...`);
  };

  const handleShareRadar = async () => {
    const categoryScope =
      activeCategory === 'code'
        ? 'Coding & Agents'
        : activeCategory === 'write'
          ? 'Chat & Research'
          : activeCategory === 'images'
            ? 'Image & Video'
            : activeCategory === 'audio'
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

  const formattedAuditDate = formatAuditDate(dataset.lastChecked);

  // Resolve active route
  const isToolRoute = currentPath.startsWith('/tool/');
  const activeToolRouteModel = isToolRoute
    ? getToolBySlug(dataset.models, currentPath.slice('/tool/'.length))
    : undefined;

  const isGuideDetailRoute = currentPath.startsWith('/guides/');
  const activeGuide = isGuideDetailRoute
    ? getGuideBySlug(currentPath.slice('/guides/'.length))
    : undefined;

  const renderPage = () => {
    if (isToolRoute && activeToolRouteModel) {
      return (
        <ToolDetail
          model={activeToolRouteModel}
          allModels={dataset.models}
          onCopyText={handleCopyText}
          onLaunch={handleLaunchTool}
        />
      );
    }

    if (currentPath === '/guides') {
      return <GuidesHub />;
    }

    if (isGuideDetailRoute && activeGuide) {
      return <GuideDetail guide={activeGuide} />;
    }

    if (currentPath === '/about') {
      return (
        <AboutPage
          verifiedCount={dataset.models.length}
          lastChecked={dataset.lastChecked}
        />
      );
    }

    if (currentPath === '/privacy') {
      return <PrivacyPage />;
    }

    if (currentPath === '/terms') {
      return <TermsPage />;
    }

    if (currentPath === '/contact') {
      return <ContactPage />;
    }

    // Default Homepage (/) — Intent-First, Calm, Apple-Inspired Utility
    return (
      <>
        {/* 1. Intent-First Hero */}
        <section
          aria-label="Search verified free AI tools"
          className="relative mx-auto max-w-4xl pt-4 pb-10 text-center sm:pt-10 sm:pb-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-8 -inset-y-10 -z-10 rounded-full bg-[radial-gradient(ellipse_64%_58%_at_50%_46%,rgba(8,10,14,0.78)_0%,rgba(8,10,14,0.34)_55%,transparent_82%)]"
          />

          <h1 className="mx-auto max-w-3xl text-balance font-display text-[clamp(2rem,4.4vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            What do you want to do for{' '}
            <span className="text-[#10B981]">$0</span>?
          </h1>

          <p className="mt-4 text-sm text-[#9CA3AF] tabular-nums sm:text-[15px]">
            {dataset.models.length} tools audited for $0 access · Zero paywalls ·{' '}
            {formattedAuditDate}
          </p>

          {/* Oversized Smoked-Glass Search Bar with Built-In ↻ Shuffle & Perched Ghost Mascot */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative mx-auto mt-8 max-w-2xl"
          >
            {/* Original Animated "Little Guy" Mascot — perched on top-left lip (zero extra vertical height) */}
            <button
              type="button"
              onClick={handleShuffleWorkflow}
              aria-label="FreeAI Nexus mascot — click to shuffle a free AI goal"
              className="group absolute -top-[30px] left-5 z-20 flex h-[38px] w-[38px] cursor-pointer items-end justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/80"
            >
              {mascotCelebrating && (
                <span
                  key={`mascot-ring-${mascotNonce}`}
                  aria-hidden="true"
                  className="ghost-ripple-emit pointer-events-none absolute inset-1 rounded-full border border-emerald-400/70"
                />
              )}
              <GhostMascot
                key={mascotCelebrating ? `mascot-${mascotNonce}` : 'mascot-idle'}
                size={38}
                idle={!mascotCelebrating}
                celebrating={mascotCelebrating}
                lookX={
                  isSearchFocused || query.length > 0
                    ? -2 + (Math.min(query.length, 32) / 32) * 5.6
                    : 0
                }
                lookY={isSearchFocused || query.length > 0 ? 1.0 : 0}
                className="drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)]"
              />
            </button>

            <div className="relative z-10 flex h-14 items-center gap-2.5 rounded-2xl border border-white/[0.12] bg-[#0B0D11]/55 pl-5 pr-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl transition-all duration-200 focus-within:border-[#10B981]/50 focus-within:bg-[#0B0D11]/70 focus-within:shadow-[0_20px_56px_rgba(0,0,0,0.55),0_0_0_1px_rgba(16,185,129,0.22),inset_0_1px_0_rgba(255,255,255,0.12)] sm:h-[60px] sm:gap-3">
              <Search
                className="h-5 w-5 shrink-0 text-[#9CA3AF]/80"
                aria-hidden="true"
              />
              <label htmlFor="intent-search-input" className="sr-only">
                Search free AI tools by task, name, or category
              </label>
              <input
                ref={inputRef}
                id="intent-search-input"
                type="text"
                value={query}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                onChange={(e) => {
                  if (activeWorkflow) {
                    setActiveWorkflow(null);
                    setCopiedWorkflowPrompt(false);
                  }
                  setQuery(e.target.value);
                }}
                placeholder="Describe a task — summarize a PDF, edit audio, write code..."
                className="w-full min-w-0 bg-transparent text-[15px] text-white placeholder:text-[#9CA3AF]/65 focus:outline-none sm:text-base"
              />

              <div className="flex shrink-0 items-center gap-2">
                {query.trim() ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#CBD5E1] transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="hidden shrink-0 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF]/70 sm:inline-block">
                    /
                  </kbd>
                )}

                <button
                  type="button"
                  onClick={handleShuffleWorkflow}
                  aria-label="Shuffle an inspiring free AI goal and tool workflow"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-emerald-400 transition-all duration-150 hover:bg-emerald-500/25 hover:text-emerald-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  <span aria-hidden="true">↻</span>
                  <span>Shuffle</span>
                </button>
              </div>
            </div>
          </form>

          {/* Compact Single-Row Smoked-Glass Workflow Bar (when shuffled) OR 4 Intent Pills */}
          {activeWorkflow ? (
            <div
              role="region"
              aria-label={`${activeWorkflow.label} tool workflow`}
              className="mx-auto mt-4 flex max-w-4xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-emerald-500/25 bg-[#0B0D11]/55 px-4 py-2.5 text-xs shadow-[0_12px_36px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:flex-nowrap"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-left">
                {workflowStepModels.map(({ step, model }, idx) => (
                  <span
                    key={`${activeWorkflow.id}-${model.id}`}
                    className="inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-emerald-400/70">
                        →
                      </span>
                    )}
                    <AppLink
                      href={`/tool/${getToolSlug(model)}`}
                      className="inline-flex items-center gap-1.5 rounded-md font-medium text-white transition-colors hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-emerald-400">
                        {idx + 1}.
                      </span>
                      <span>{model.name}</span>
                    </AppLink>
                  </span>
                ))}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyWorkflowPrompt}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-emerald-300 transition-colors hover:bg-emerald-500/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  {copiedWorkflowPrompt ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy Starter Prompt</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#9CA3AF] transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  Clear
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {INTENT_PILLS.map((intent) => {
                const isSelected =
                  query.trim().toLowerCase() === intent.toLowerCase();
                return (
                  <button
                    key={intent}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleIntentSelect(intent)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                      isSelected
                        ? 'border-[#10B981]/35 bg-[#10B981]/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'border-white/[0.08] bg-[#0B0D11]/35 text-[#9CA3AF] backdrop-blur-md hover:border-white/[0.18] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    {intent}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Unified Control Dock + Hardware-Clean 3-Column Tool Grid */}
        <section
          aria-label="Free AI tool directory"
          className="mx-auto max-w-6xl space-y-6"
        >
          {/* ONE Single Horizontal Glass Control Dock */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl border border-white/[0.08] bg-[#0B0D11]/40 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
            <nav
              aria-label="Filter tools by category"
              className="mr-1 flex shrink-0 items-center gap-1 border-r border-white/10 pr-3"
            >
              {CATEGORY_FILTERS.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:text-[13px] ${
                      isActive
                        ? 'border-[#10B981]/30 bg-[#10B981]/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'border-transparent bg-transparent text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </nav>

            <div
              role="group"
              aria-label="Quick access filters"
              className="flex shrink-0 items-center gap-2 pl-1"
            >
              <button
                type="button"
                aria-pressed={noSignupOnly}
                onClick={() => setNoSignupOnly((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:text-[13px] ${
                  noSignupOnly
                    ? 'border-[#10B981]/50 bg-[#10B981]/[0.18] text-white shadow-[0_0_16px_rgba(16,185,129,0.24),inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'border-white/[0.14] bg-white/[0.04] text-[#CBD5E1] hover:border-[#10B981]/40 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <Zap
                  className={`h-3.5 w-3.5 ${
                    noSignupOnly ? 'text-emerald-300' : 'text-[#10B981]'
                  }`}
                  aria-hidden="true"
                />
                <span>No Sign-Up</span>
              </button>

              <button
                type="button"
                aria-pressed={runsLocallyOnly}
                onClick={() => setRunsLocallyOnly((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:text-[13px] ${
                  runsLocallyOnly
                    ? 'border-[#10B981]/50 bg-[#10B981]/[0.18] text-white shadow-[0_0_16px_rgba(16,185,129,0.24),inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'border-white/[0.14] bg-white/[0.04] text-[#CBD5E1] hover:border-[#10B981]/40 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <Lock
                  className={`h-3.5 w-3.5 ${
                    runsLocallyOnly ? 'text-emerald-300' : 'text-emerald-400/90'
                  }`}
                  aria-hidden="true"
                />
                <span>Runs Locally</span>
              </button>
            </div>

            <span className="ml-auto hidden shrink-0 pl-4 pr-3 font-mono text-xs tabular-nums text-[#9CA3AF]/70 md:inline">
              {filteredModels.length}{' '}
              {filteredModels.length === 1 ? 'tool' : 'tools'}
            </span>
          </div>

          {/* Tool Grid */}
          <div ref={directoryGridRef} className="scroll-mt-8 space-y-8">
            {visibleModels.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {visibleModels.map((model) => (
                    <ToolCard
                      key={model.id}
                      model={model}
                      onLaunch={handleLaunchTool}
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
                          className="inline-flex h-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B0D11]/35 px-3.5 text-xs font-medium text-[#CBD5E1] backdrop-blur-xl transition-all hover:border-white/[0.2] hover:bg-[#0B0D11]/55 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/[0.08] disabled:hover:bg-[#0B0D11]/35 disabled:hover:text-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 whitespace-nowrap"
                        >
                          ← Prev
                        </button>

                        {paginationItems.map((item, idx) =>
                          item === 'ellipsis' ? (
                            <span
                              key={`ellipsis-${idx}`}
                              aria-hidden="true"
                              className="inline-flex h-9 w-7 items-center justify-center text-xs text-[#9CA3AF]/70"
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
                              className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2.5 text-xs font-medium tabular-nums backdrop-blur-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                                safePage === item
                                  ? 'border-[#10B981]/35 bg-[#10B981]/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                                  : 'border-white/[0.08] bg-[#0B0D11]/35 text-[#9CA3AF] hover:border-white/[0.2] hover:bg-[#0B0D11]/55 hover:text-white'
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
                          className="inline-flex h-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B0D11]/35 px-3.5 text-xs font-medium text-[#CBD5E1] backdrop-blur-xl transition-all hover:border-white/[0.2] hover:bg-[#0B0D11]/55 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/[0.08] disabled:hover:bg-[#0B0D11]/35 disabled:hover:text-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 whitespace-nowrap"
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
                      className="ml-1 inline-flex h-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B0D11]/35 px-3.5 text-xs font-medium text-[#9CA3AF] backdrop-blur-xl transition-all hover:border-[#10B981]/35 hover:bg-[#0B0D11]/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 whitespace-nowrap"
                    >
                      {showAllPages
                        ? 'Show Pages'
                        : `Show All (${filteredModels.length})`}
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B0D11]/35 px-6 py-20 text-center backdrop-blur-xl">
                <p className="text-sm text-[#9CA3AF]">
                  No tools matched your search or filter.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.12] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#10B981]/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </>
    );
  };

  return (
    <div
      id="top"
      className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#080A0E] to-[#0B0D11] text-white"
    >
      {/* Subtle Centered Ambient Radar Field */}
      <AmbientRadarField
        models={dataset.models}
        pulse={sonarPulse}
        sonarShockwave={false}
        shockwaveNonce={0}
      />

      {/* Top Navigation */}
      <TopNav
        brandName={dataset.brandName}
        verifiedCount={dataset.models.length}
        currentPath={currentPath}
        alerts={dataset.paywallAlerts}
        activeAlertIndex={alertIndex}
        justShared={justShared}
        onNextAlert={() =>
          setAlertIndex((prev) => (prev + 1) % dataset.paywallAlerts.length)
        }
        onSelectAlertTarget={(toolName) => {
          if (currentPath !== '/') {
            navigateTo('/');
          }
          setActiveWorkflow(null);
          setCopiedWorkflowPrompt(false);
          setActiveCategory('all');
          setNoSignupOnly(false);
          setRunsLocallyOnly(false);
          setQuery(toolName);
          triggerSonarPulse();
        }}
        onShareStatus={handleShareRadar}
      />

      <main className="relative z-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        {renderPage()}
      </main>

      {/* Live Telemetry Bar */}
      <LiveTelemetryBar
        verifiedCount={dataset.models.length}
        visits={visits}
        launches={launches}
        lastChecked={dataset.lastChecked}
      />

      {/* Global Footer */}
      <Footer lastChecked={dataset.lastChecked} />

      {/* Minimal Toast Notification */}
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
