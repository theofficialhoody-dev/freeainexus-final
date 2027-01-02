import { Check, Lock, Search, Star, X, Zap } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { GhostMascot } from './components/BrandLogo';
import { Footer } from './components/Footer';
import { LiveTelemetryBar } from './components/LiveTelemetryBar';
import { LoadoutCard } from './components/LoadoutCard';
import { ToolCard } from './components/ToolCard';
import { TopNav } from './components/TopNav';
import { getGuideBySlug } from './data/guides';
import { SHUFFLE_WORKFLOWS, shuffleGoals } from './data/humanGoals';
import rawModelsData from './data/models.json';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import { useSavedStack } from './hooks/useSavedStack';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { GuideDetail } from './pages/GuideDetail';
import { GuidesHub } from './pages/GuidesHub';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { ToolDetail } from './pages/ToolDetail';
import { RadarDataset, RadarModel } from './types/radar';
import {
  ShuffleWorkflow,
  buildLoadoutFromQuery,
  buildLoadoutFromWorkflow,
  getNextSwapToolId,
} from './utils/loadoutBuilder';
import { normalizePathname } from './utils/navigation';
import { buildRadarSummary, isWebReady, routeModels } from './utils/router';
import { applyDocumentMeta, getRouteMeta, getToolBySlug } from './utils/seo';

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

const CATEGORY_AMBIENT_GLOW: Record<CategoryFilterId, string> = {
  all: 'rgba(16,185,129,0.12)',
  beginner: 'rgba(16,185,129,0.15)',
  write: 'rgba(20,184,166,0.14)',
  code: 'rgba(16,185,129,0.16)',
  images: 'rgba(52,211,153,0.14)',
  audio: 'rgba(110,231,183,0.13)',
};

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
  const [swapOverrides, setSwapOverrides] = useState<Record<number, string>>(
    {}
  );
  const [dismissedQueryKey, setDismissedQueryKey] = useState<string | null>(
    null
  );
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [runsLocallyOnly, setRunsLocallyOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllPages, setShowAllPages] = useState(false);
  const [sonarPulse, setSonarPulse] = useState(false);
  const [sonarShockwave, setSonarShockwave] = useState(false);
  const [shockwaveNonce, setShockwaveNonce] = useState(0);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [mascotCelebrating, setMascotCelebrating] = useState(false);
  const [mascotNonce, setMascotNonce] = useState(0);
  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const { visits, launches, trackLaunch } = useLiveMetrics();
  const { savedIds, savedCount, toggleSaved, saveMany, isSaved } =
    useSavedStack();

  const inputRef = useRef<HTMLInputElement>(null);
  const directoryGridRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const shockwaveTimerRef = useRef<number | null>(null);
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

  const triggerSonarShockwave = () => {
    setShockwaveNonce((prev) => prev + 1);
    setSonarShockwave(true);
    if (shockwaveTimerRef.current) {
      window.clearTimeout(shockwaveTimerRef.current);
    }
    shockwaveTimerRef.current = window.setTimeout(() => {
      setSonarShockwave(false);
    }, 680);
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
          setSwapOverrides({});
          setDismissedQueryKey(null);
          setQuery('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPath, query, activeWorkflow]);

  useEffect(() => {
    if (savedOnly && savedCount === 0) {
      setSavedOnly(false);
    }
  }, [savedOnly, savedCount]);

  useEffect(() => {
    setCurrentPage(1);
    setShowAllPages(false);
  }, [query, activeCategory, noSignupOnly, runsLocallyOnly, savedOnly]);

  const normalizedQueryKey = query.trim().toLowerCase();

  const activeLoadout = useMemo(() => {
    if (normalizedQueryKey.length >= 2 && dismissedQueryKey !== normalizedQueryKey) {
      return buildLoadoutFromQuery(query, dataset.models, swapOverrides);
    }
    if (activeWorkflow) {
      return buildLoadoutFromWorkflow(
        activeWorkflow,
        dataset.models,
        swapOverrides
      );
    }
    return null;
  }, [
    normalizedQueryKey,
    dismissedQueryKey,
    query,
    activeWorkflow,
    swapOverrides,
  ]);

  const searchRanked = useMemo(() => {
    return routeModels(dataset.models, query);
  }, [query]);

  const filteredModels = useMemo(() => {
    const baseModels = searchRanked.map(({ model }) => model);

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
      if (savedOnly && !savedIds.includes(model.id)) {
        return false;
      }
      return true;
    });

    if (
      (activeCategory === 'all' || activeCategory === 'beginner') &&
      !noSignupOnly &&
      !runsLocallyOnly &&
      !savedOnly &&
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
    searchRanked,
    activeCategory,
    noSignupOnly,
    runsLocallyOnly,
    savedOnly,
    savedIds,
    query,
  ]);

  const isRadarFiltered =
    activeCategory !== 'all' ||
    noSignupOnly ||
    runsLocallyOnly ||
    savedOnly ||
    Boolean(query.trim());

  const highlightedRadarIds = useMemo(
    () => new Set(filteredModels.map((m) => m.id)),
    [filteredModels]
  );

  const beaconRadarIds = useMemo(
    () => new Set((activeLoadout?.steps || []).map((step) => step.model.id)),
    [activeLoadout]
  );

  const ambientGlow = savedOnly
    ? 'rgba(250,204,21,0.10)'
    : CATEGORY_AMBIENT_GLOW[activeCategory];

  const isWorkflowStackSaved =
    Boolean(activeLoadout && activeLoadout.steps.length > 0) &&
    activeLoadout!.steps.every((step) => isSaved(step.model.id));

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
    activeCategory !== 'all' ||
    noSignupOnly ||
    runsLocallyOnly ||
    savedOnly;

  const resetAllFilters = () => {
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setQuery('');
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setSavedOnly(false);
  };

  const handleClearSearch = () => {
    setQuery('');
    setSwapOverrides({});
    setDismissedQueryKey(null);
    inputRef.current?.focus();
  };

  const handleCloseLoadout = () => {
    if (normalizedQueryKey.length >= 2) {
      setDismissedQueryKey(normalizedQueryKey);
    }
    setActiveWorkflow(null);
    setSwapOverrides({});
  };

  const handleCategorySelect = (catId: CategoryFilterId) => {
    setQuery('');
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setActiveCategory(catId);
  };

  const handleToggleNoSignup = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setNoSignupOnly((prev) => !prev);
  };

  const handleToggleRunsLocally = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setRunsLocallyOnly((prev) => !prev);
  };

  const handleToggleSavedOnly = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setSavedOnly((prev) => !prev);
  };

  const handleToggleWorkflowStack = () => {
    if (!activeLoadout || !activeLoadout.steps.length) return;
    const ids = activeLoadout.steps.map((step) => step.model.id);
    if (isWorkflowStackSaved) {
      ids.forEach((id) => {
        if (savedIds.includes(id)) toggleSaved(id);
      });
      showToast('Removed workflow tools from My Stack.');
    } else {
      saveMany(ids);
      triggerMascotCelebrate();
      showToast(`Saved ${ids.length} tools to My Stack.`);
    }
  };

  const handleSwapLoadoutStep = (stepIndex: number) => {
    if (!activeLoadout) return;
    const currentStep = activeLoadout.steps[stepIndex];
    if (!currentStep) return;
    const otherIds = new Set(
      activeLoadout.steps
        .filter((_, idx) => idx !== stepIndex)
        .map((step) => step.model.id)
    );
    const nextId = getNextSwapToolId(
      currentStep.model,
      dataset.models,
      otherIds
    );
    const nextModel = dataset.models.find((m) => m.id === nextId);
    setSwapOverrides((prev) => ({ ...prev, [stepIndex]: nextId }));
    if (nextModel && nextModel.id !== currentStep.model.id) {
      showToast(`Swapped Step ${stepIndex + 1} to ${nextModel.name}.`);
    }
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

    // Never keep an old search query overriding the freshly shuffled stack
    setQuery('');
    setDismissedQueryKey(null);
    setSwapOverrides({});
    setActiveWorkflow(next);
    triggerSonarPulse();
    triggerSonarShockwave();
    triggerMascotCelebrate();
  };

  const handleIntentSelect = (intent: string) => {
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    if (query.trim().toLowerCase() === intent.toLowerCase()) {
      setQuery('');
      return;
    }
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setSavedOnly(false);
    setQuery(intent);
    triggerSonarPulse();
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActiveWorkflow(null);
    setDismissedQueryKey(null);
    triggerSonarPulse();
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
          isSaved={isSaved(activeToolRouteModel.id)}
          onToggleSave={(m) => {
            const wasSaved = isSaved(m.id);
            toggleSaved(m.id);
            showToast(
              wasSaved
                ? `${m.name} removed from My Stack.`
                : `${m.name} saved to My Stack.`
            );
          }}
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
        {/* 1. Unified Command Stage: Telemetry Pill + Headline + Merged Search/Shuffle + Live Loadout Card */}
        <section
          aria-label="Build a free AI loadout or search verified tools"
          className="relative mx-auto max-w-4xl pt-4 pb-10 text-center sm:pt-10 sm:pb-14"
        >
          {/* Soft diffused radial emerald spotlight behind the hero stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-12 -top-16 bottom-0 -z-10 bg-[radial-gradient(ellipse_60%_54%_at_50%_20%,rgba(16,185,129,0.20)_0%,rgba(16,185,129,0.07)_38%,rgba(10,13,12,0)_72%)]"
          />

          {/* Refined ambient telemetry pill */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0B0F0E]/75 px-3.5 py-1.5 text-[12px] font-medium tabular-nums text-[#CBD5E1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:text-[12.5px]">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span className="whitespace-nowrap">
              {dataset.models.length} tools verified $0
            </span>
            <span aria-hidden="true" className="text-white/25">
              •
            </span>
            <span className="whitespace-nowrap text-[#9CA3AF]">
              Audited every 6h
            </span>
          </div>

          <h1 className="mx-auto max-w-3xl text-balance font-display text-[clamp(2rem,4.6vw,3.65rem)] font-semibold leading-[1.06] tracking-[-0.032em] text-white">
            What do you want to do for{' '}
            <span className="text-[#10B981]">$0</span>?
          </h1>

          {/* Single Unified Command Stage (Search + Shuffle merged together) */}
          <div className="relative mx-auto mt-7 max-w-3xl rounded-3xl border border-white/[0.08] bg-[#0B0F0E]/72 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_26px_70px_-20px_rgba(0,0,0,0.78)] backdrop-blur-xl sm:p-4">
            {sonarShockwave && (
              <span
                key={`stage-sonar-${shockwaveNonce}`}
                aria-hidden="true"
                className="sonar-thin-ring pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[200px] w-[200px] rounded-full border border-emerald-400/65"
              />
            )}

            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              {/* Goal input */}
              <div className="flex h-[52px] min-w-0 flex-1 items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#070A09]/80 px-4 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-emerald-400/50 focus-within:shadow-[0_0_28px_-6px_rgba(16,185,129,0.25)]">
                <Search
                  className="h-4 w-4 shrink-0 text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <label htmlFor="intent-search-input" className="sr-only">
                  Describe any goal to build a free AI loadout
                </label>
                <input
                  ref={inputRef}
                  id="intent-search-input"
                  type="text"
                  value={query}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setActiveWorkflow(null);
                    setSwapOverrides({});
                    setDismissedQueryKey(null);
                    setQuery(nextVal);
                  }}
                  placeholder="Describe any goal or tap Shuffle..."
                  className="w-full min-w-0 bg-transparent text-[15px] text-white placeholder:text-[#9CA3AF]/70 focus:outline-none"
                />

                {query.trim() ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#9CA3AF] transition-colors duration-200 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="hidden shrink-0 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF]/70 sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              {/* Unified Hero Shuffle Trigger */}
              <button
                type="button"
                onClick={handleShuffleWorkflow}
                className="group/hero inline-flex h-[52px] shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-gradient-to-b from-emerald-500/24 to-emerald-600/14 px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_12px_32px_-10px_rgba(16,185,129,0.4)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-emerald-300/60 hover:from-emerald-500/32 hover:to-emerald-600/22 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <span
                  aria-hidden="true"
                  className="relative flex h-5 w-5 shrink-0 items-center justify-center"
                >
                  {mascotCelebrating && (
                    <span
                      key={`mascot-pulse-${mascotNonce}`}
                      className="ghost-ripple-emit pointer-events-none absolute inset-0 rounded-full border border-emerald-300/80"
                    />
                  )}
                  <GhostMascot
                    key={
                      mascotCelebrating ? `mascot-${mascotNonce}` : 'mascot-idle'
                    }
                    size={20}
                    idle={!mascotCelebrating}
                    lookX={isSearchFocused || query.length > 0 ? -2.0 : 0}
                    lookY={0}
                    className={
                      mascotCelebrating
                        ? 'ghost-bar-celebrate'
                        : 'drop-shadow-[0_0_6px_rgba(16,185,129,0.4)] transition-transform duration-200 group-hover/hero:scale-110'
                    }
                  />
                </span>
                <span className="whitespace-nowrap">Shuffle a $0 AI Stack</span>
              </button>
            </form>

            {/* Quick intent starters (when no loadout card is open) */}
            {!activeLoadout && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 pt-1">
                {INTENT_PILLS.map((intent) => {
                  const isSelected =
                    query.trim().toLowerCase() === intent.toLowerCase();
                  return (
                    <button
                      key={intent}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleIntentSelect(intent)}
                      className={`min-h-[34px] cursor-pointer rounded-full border px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                        isSelected
                          ? 'border-[#10B981]/40 bg-[#10B981]/[0.16] text-white'
                          : 'border-white/[0.08] bg-white/[0.025] text-[#9CA3AF] hover:border-white/[0.18] hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      {intent}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Dynamic 3-Step Playable Loadout Card */}
            {activeLoadout && (
              <LoadoutCard
                loadout={activeLoadout}
                isStackSaved={isWorkflowStackSaved}
                onShuffleAgain={handleShuffleWorkflow}
                onClose={handleCloseLoadout}
                onSwapStep={handleSwapLoadoutStep}
                onCopyPrompt={handleCopyText}
                onToggleSaveStack={handleToggleWorkflowStack}
                onLaunchTool={handleLaunchTool}
              />
            )}
          </div>
          <p className="sr-only">Last audited {formattedAuditDate}.</p>
        </section>

        {/* 2. Unified Control Dock + Precision-Hardware 3-Column Tool Grid */}
        <section
          aria-label="Free AI tool directory"
          className="mx-auto max-w-6xl space-y-6"
        >
          {/* ONE Single Horizontal Glass Control Dock with smooth right-edge fade mask */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl border border-white/[0.08] bg-[#0B0D11]/45 p-1.5 pr-12 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl [mask-image:linear-gradient(to_right,black_85%,transparent_100%)] md:pr-1.5 md:[mask-image:none]">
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
                    onClick={() => handleCategorySelect(cat.id)}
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
                onClick={handleToggleNoSignup}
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
                onClick={handleToggleRunsLocally}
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

              {savedCount > 0 && (
                <button
                  type="button"
                  aria-pressed={savedOnly}
                  onClick={handleToggleSavedOnly}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:text-[13px] ${
                    savedOnly
                      ? 'border-amber-400/50 bg-amber-400/[0.16] text-amber-100 shadow-[0_0_16px_rgba(250,204,21,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]'
                      : 'border-white/[0.14] bg-white/[0.04] text-[#CBD5E1] hover:border-amber-400/40 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      savedOnly
                        ? 'fill-amber-300 text-amber-300'
                        : 'text-amber-300/90'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">Saved ({savedCount})</span>
                </button>
              )}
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
      className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#0A0D0C] via-[#0B0E0D] to-[#080A09] text-white"
    >
      {/* Subtle Centered Ambient Radar Field */}
      <AmbientRadarField
        models={dataset.models}
        pulse={sonarPulse}
        sonarShockwave={sonarShockwave}
        shockwaveNonce={shockwaveNonce}
        highlightedIds={highlightedRadarIds}
        isFiltered={isRadarFiltered}
        beaconIds={beaconRadarIds}
        ambientGlow={ambientGlow}
      />

      {/* Top Navigation */}
      <TopNav
        brandName={dataset.brandName}
        currentPath={currentPath}
        justShared={justShared}
        onShareStatus={handleShareRadar}
        verifiedCount={dataset.models.length}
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
