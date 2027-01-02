import { Bookmark, Check, Lock, Search, Star, X, Zap } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { GhostMascot } from './components/BrandLogo';
import { Footer } from './components/Footer';
import { LoadoutCard } from './components/LoadoutCard';
import { SavedLoadoutsDrawer } from './components/SavedLoadoutsDrawer';
import { ToolCard } from './components/ToolCard';
import { TopNav } from './components/TopNav';
import { getGuideBySlug } from './data/guides';
import { SHUFFLE_WORKFLOWS, shuffleGoals } from './data/humanGoals';
import rawModelsData from './data/models.json';
import { useLiveMetrics } from './hooks/useLiveMetrics';
import {
  SavedLoadout,
  getLoadoutSignature,
  useSavedStack,
} from './hooks/useSavedStack';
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
  buildLoadoutFromIds,
  buildLoadoutFromQuery,
  buildLoadoutFromWorkflow,
  getNextSwapToolId,
} from './utils/loadoutBuilder';
import { normalizePathname } from './utils/navigation';
import { buildRadarSummary, isWebReady, routeModels } from './utils/router';
import { applyDocumentMeta, getRouteMeta, getToolBySlug } from './utils/seo';

const dataset = rawModelsData as RadarDataset;

const INITIAL_VISIBLE_TOOLS = 12;
const LOAD_MORE_STEP = 16;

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
    () => SHUFFLE_WORKFLOWS[0] || null
  );
  const [workflowSource, setWorkflowSource] = useState<'daily' | 'shuffle'>(
    'daily'
  );
  const [sharedStackState, setSharedStackState] = useState<{
    toolIds: string[];
    label?: string;
    summary?: string;
    starterPrompt?: string;
  } | null>(null);
  const [swapOverrides, setSwapOverrides] = useState<Record<number, string>>(
    {}
  );
  const [dismissedQueryKey, setDismissedQueryKey] = useState<string | null>(
    null
  );
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [auditPopoverOpen, setAuditPopoverOpen] = useState(false);
  const [isDockStuck, setIsDockStuck] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [runsLocallyOnly, setRunsLocallyOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_TOOLS);
  const [sonarPulse, setSonarPulse] = useState(false);
  const [sonarShockwave, setSonarShockwave] = useState(false);
  const [shockwaveNonce, setShockwaveNonce] = useState(0);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [mascotCelebrating, setMascotCelebrating] = useState(false);
  const [mascotNonce, setMascotNonce] = useState(0);
  const [justShared, setJustShared] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const { trackLaunch } = useLiveMetrics();
  const {
    savedIds,
    savedCount,
    savedLoadouts,
    savedLoadoutsCount,
    toggleSaved,
    saveMany,
    saveLoadout,
    removeLoadout,
    isLoadoutSaved,
    isSaved,
  } = useSavedStack();

  const inputRef = useRef<HTMLInputElement>(null);
  const directoryGridRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const auditPopoverRef = useRef<
    (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
      matches: (s: string) => boolean;
    }) | null
  >(null);
  const nextInjectSlotRef = useRef<number>(2);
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

  // Automatically load a shared 3-step stack if `?stack=id1,id2,id3` is present in the URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const stackParam = params.get('stack');
    if (!stackParam) return;
    const ids = stackParam
      .split(',')
      .map((s) => s.trim())
      .filter((id) => dataset.models.some((m) => m.id === id))
      .slice(0, 3);
    if (ids.length === 0) return;

    setSharedStackState({ toolIds: ids });
    setActiveWorkflow(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setQuery('');
  }, []);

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
        if (activeWorkflow || sharedStackState || query.trim()) {
          setActiveWorkflow(null);
          setSharedStackState(null);
          setSwapOverrides({});
          setDismissedQueryKey(null);
          setQuery('');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPath, query, activeWorkflow, sharedStackState]);

  useEffect(() => {
    if (savedOnly && savedCount === 0) {
      setSavedOnly(false);
    }
  }, [savedOnly, savedCount]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_TOOLS);
  }, [query, activeCategory, noSignupOnly, runsLocallyOnly, savedOnly]);

  const normalizedQueryKey = query.trim().toLowerCase();

  const activeLoadout = useMemo(() => {
    if (normalizedQueryKey.length >= 2 && dismissedQueryKey !== normalizedQueryKey) {
      return buildLoadoutFromQuery(query, dataset.models, swapOverrides);
    }
    if (sharedStackState) {
      return buildLoadoutFromIds(sharedStackState.toolIds, dataset.models, {
        label: sharedStackState.label,
        summary: sharedStackState.summary,
        starterPrompt: sharedStackState.starterPrompt,
        swapOverrides,
        source: 'shared',
      });
    }
    if (activeWorkflow) {
      return buildLoadoutFromWorkflow(
        activeWorkflow,
        dataset.models,
        swapOverrides,
        workflowSource
      );
    }
    return null;
  }, [
    normalizedQueryKey,
    dismissedQueryKey,
    query,
    sharedStackState,
    activeWorkflow,
    workflowSource,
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
    isLoadoutSaved(activeLoadout!.steps.map((step) => step.model.id));

  const visibleModels = filteredModels.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredModels.length - visibleModels.length);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    activeCategory !== 'all' ||
    noSignupOnly ||
    runsLocallyOnly ||
    savedOnly;

  const resetAllFilters = () => {
    setActiveWorkflow(null);
    setSharedStackState(null);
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
    setSharedStackState(null);
    setSwapOverrides({});
  };

  const handleCategorySelect = (catId: CategoryFilterId) => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setActiveCategory(catId);
  };

  const handleToggleNoSignup = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setNoSignupOnly((prev) => !prev);
  };

  const handleToggleRunsLocally = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setRunsLocallyOnly((prev) => !prev);
  };

  const handleToggleSavedOnly = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setSavedOnly((prev) => !prev);
  };

  const handleToggleWorkflowStack = () => {
    if (!activeLoadout || !activeLoadout.steps.length) return;
    const ids = activeLoadout.steps.map((step) => step.model.id);
    const signature = getLoadoutSignature(ids);
    if (isWorkflowStackSaved) {
      removeLoadout(signature);
      showToast('Removed loadout from Saved.');
    } else {
      saveLoadout({
        label: activeLoadout.label,
        summary: activeLoadout.summary,
        starterPrompt: activeLoadout.starterPrompt,
        toolIds: ids,
      });
      saveMany(ids);
      triggerMascotCelebrate();
      showToast('Saved loadout to your daily toolkit.');
    }
  };

  const handleShareLoadout = async (toolIds: string[]) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.search = `?stack=${toolIds.slice(0, 3).join(',')}`;
    url.hash = '';
    const shareUrl = url.toString();
    window.history.replaceState({}, '', `?stack=${toolIds.slice(0, 3).join(',')}`);
    await copyToClipboard(shareUrl);
    triggerMascotCelebrate();
    showToast('Shareable stack link copied.');
  };

  const handleLoadSavedLoadout = (saved: SavedLoadout) => {
    setSavedDrawerOpen(false);
    setQuery('');
    setDismissedQueryKey(null);
    setSwapOverrides({});
    setActiveWorkflow(null);
    setSharedStackState({
      toolIds: saved.toolIds,
      label: saved.label,
      summary: saved.summary,
      starterPrompt: saved.starterPrompt,
    });
    triggerSonarPulse();
    triggerMascotCelebrate();
    showToast(`Loaded "${saved.label}".`);
  };

  const handleDeleteSavedLoadout = (id: string) => {
    removeLoadout(id);
    showToast('Deleted saved loadout.');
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
    setSharedStackState(null);
    setDismissedQueryKey(null);
    setSwapOverrides({});
    setWorkflowSource('shuffle');
    setActiveWorkflow(next);
    triggerSonarPulse();
    triggerSonarShockwave();
    triggerMascotCelebrate();
  };

  const handleIntentSelect = (intent: string) => {
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    if (query.trim().toLowerCase() === intent.toLowerCase()) {
      setQuery('');
      setActiveWorkflow(SHUFFLE_WORKFLOWS[0] || null);
      setWorkflowSource('daily');
      return;
    }
    setActiveWorkflow(null);
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setSavedOnly(false);
    setQuery(intent);
    triggerSonarPulse();
    triggerMascotCelebrate();
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActiveWorkflow(null);
    setSharedStackState(null);
    setDismissedQueryKey(null);
    triggerSonarPulse();
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(filteredModels.length, prev + LOAD_MORE_STEP));
  };

  const handleCopyText = async (text: string, customToast?: string) => {
    await copyToClipboard(text);
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleLaunchTool = (model: RadarModel) => {
    trackLaunch();
    showToast(`Opening ${model.name}...`);
  };

  const handleToggleAuditPopover = () => {
    const el = auditPopoverRef.current;
    if (el && typeof el.showPopover === 'function' && typeof el.hidePopover === 'function') {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover();
          setAuditPopoverOpen(false);
        } else {
          el.showPopover();
          setAuditPopoverOpen(true);
        }
        return;
      } catch {
        // Fallback below
      }
    }
    setAuditPopoverOpen((prev) => !prev);
  };

  useEffect(() => {
    const el = auditPopoverRef.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      const evt = e as Event & { newState?: string };
      setAuditPopoverOpen(evt.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, [currentPath]);

  useEffect(() => {
    if (typeof window === 'undefined' || currentPath !== '/') {
      setIsDockStuck(false);
      return;
    }
    const updateStuck = () => {
      const el = dockRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setIsDockStuck(rect.top <= 1);
    };
    updateStuck();
    window.addEventListener('scroll', updateStuck, { passive: true });
    return () => window.removeEventListener('scroll', updateStuck);
  }, [currentPath]);

  const categoryCounts = useMemo(() => {
    const m = dataset.models;
    return {
      all: m.length,
      beginner: m.filter((item) => item.isBeginnerPick === true).length,
      write: m.filter((item) => item.category === 'Chat & Research').length,
      code: m.filter((item) => item.category === 'Coding & Agents').length,
      images: m.filter((item) => item.category === 'Image & Video').length,
      audio: m.filter((item) => item.category === 'Music & Audio').length,
      noSignup: m.filter((item) => item.noSignup === true).length,
      local: m.filter((item) => item.runsLocally === true).length,
    };
  }, []);

  const handleAddToolToLoadout = (model: RadarModel) => {
    if (!activeLoadout || activeLoadout.steps.length === 0) {
      const fallbackIds = [
        model.id,
        ...dataset.models
          .filter((m) => m.id !== model.id && m.category !== model.category)
          .slice(0, 2)
          .map((m) => m.id),
      ];
      setActiveWorkflow(null);
      setQuery('');
      setDismissedQueryKey(null);
      setSwapOverrides({});
      setSharedStackState({
        toolIds: fallbackIds,
        label: `Custom ${model.name} Stack`,
      });
      nextInjectSlotRef.current = 1;
      triggerSonarPulse();
      triggerMascotCelebrate();
      showToast(`Added ${model.name} as Step 1.`);
      return;
    }

    const existingIdx = activeLoadout.steps.findIndex(
      (step) => step.model.id === model.id
    );
    if (existingIdx !== -1) {
      showToast(`${model.name} is already Step ${existingIdx + 1}.`);
      return;
    }

    const slot = Math.min(
      nextInjectSlotRef.current,
      activeLoadout.steps.length - 1
    );
    setSwapOverrides((prev) => ({ ...prev, [slot]: model.id }));
    nextInjectSlotRef.current = slot <= 0 ? activeLoadout.steps.length - 1 : slot - 1;
    triggerSonarPulse();
    triggerMascotCelebrate();
    showToast(`Added ${model.name} to Step ${slot + 1} of your loadout.`);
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
        {/* 1. Zero-Scroll Hero + Unified Command Pill + Symmetric 2x2 Goal Pills + Today's $0 Loadout Card */}
        <section
          aria-label="Build a free AI loadout or search verified tools"
          className="relative mx-auto max-w-3xl pt-2 pb-8 text-center sm:pt-6 sm:pb-12"
        >
          {/* Quiet live audit anchor button + Saved (X) drawer pill */}
          <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2 sm:mb-3.5">
            <button
              type="button"
              onClick={handleToggleAuditPopover}
              aria-haspopup="dialog"
              aria-expanded={auditPopoverOpen}
              aria-controls="audit-telemetry-popover"
              className="audit-pill-anchor optical-pill optical-trim inline-flex min-h-[30px] cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 text-[12px] font-medium tabular-nums text-[#8FA199] backdrop-blur-md transition-all duration-200 hover:border-emerald-400/40 hover:text-[#F4F7F5] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
              </span>
              <span className="whitespace-nowrap">
                {dataset.models.length} tools verified $0
              </span>
            </button>

            {/* CSS Anchor-Positioned Live Audit Telemetry Popover */}
            <div
              ref={auditPopoverRef}
              id="audit-telemetry-popover"
              popover="auto"
              data-open={auditPopoverOpen ? 'true' : 'false'}
              role="dialog"
              aria-label="Live zero-paywall audit details"
              className="audit-telemetry-popover sheet-spring squircle-card squircle-2xl border border-white/[0.12] border-t-white/20 bg-[#0C110F]/95 p-4 text-left shadow-[0_24px_60px_-12px_rgba(0,0,0,0.88),0_0_28px_-12px_rgba(16,185,129,0.3)] backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" aria-hidden="true" />
                  <span className="font-display text-[13px] font-semibold text-[#F4F7F5]">
                    Live 6-Hour Audit
                  </span>
                </div>
                <span className="font-mono text-[10.5px] tabular-nums text-emerald-300">
                  0 paywalls
                </span>
              </div>

              <dl className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                    Verified
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#F4F7F5]">
                    {categoryCounts.all}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                    No Sign-Up
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-300">
                    {categoryCounts.noSignup}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-wider text-[#7F8F88]">
                    Local
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-200">
                    {categoryCounts.local}
                  </dd>
                </div>
              </dl>

              <p className="mt-2.5 text-[11.5px] leading-relaxed text-[#95A39D]">
                Automated paywall &amp; free-tier verification checks run every 6 hours. Last audited{' '}
                <span className="font-medium text-[#E5E7EB]">{formattedAuditDate}</span>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSavedDrawerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={savedDrawerOpen}
              className={`optical-trim inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap tabular-nums backdrop-blur-md transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                savedLoadoutsCount > 0
                  ? 'border-amber-400/35 bg-amber-400/[0.12] text-amber-200 hover:bg-amber-400/[0.18]'
                  : 'border-white/[0.08] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/40 hover:text-[#F4F7F5]'
              }`}
            >
              <Bookmark
                className={`h-3 w-3 shrink-0 ${
                  savedLoadoutsCount > 0 ? 'fill-amber-300 text-amber-300' : 'text-[#8FA199]'
                }`}
                aria-hidden="true"
              />
              <span>Saved ({savedLoadoutsCount})</span>
            </button>
          </div>

          <h1 className="mx-auto max-w-2xl text-balance font-display text-[clamp(1.75rem,4.4vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.028em] text-[#F4F7F5]">
            What do you want to build for{' '}
            <span className="text-[#10B981]">$0</span>?
          </h1>

          {/* Single Unified Glass Command Pill (Search + Inline Glowing Shuffle Pill) */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative mx-auto mt-4 max-w-2xl sm:mt-6"
          >
            {sonarShockwave && (
              <span
                key={`stage-sonar-${shockwaveNonce}`}
                aria-hidden="true"
                className="sonar-thin-ring pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[180px] w-[180px] rounded-full border border-emerald-400/65"
              />
            )}
            <div className="flex h-[52px] items-center gap-2 rounded-full border border-white/[0.1] border-t-white/[0.16] bg-[#0F1412]/80 pl-4 pr-1.5 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.78)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-emerald-400/50 focus-within:shadow-[0_0_32px_-8px_rgba(16,185,129,0.3)] sm:h-[56px] sm:gap-2.5 sm:pl-5">
              <Search
                className="h-4 w-4 shrink-0 text-[#8A9892]"
                aria-hidden="true"
              />
              <label htmlFor="intent-search-input" className="sr-only">
                Describe a goal to build a free AI loadout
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
                  setSharedStackState(null);
                  setSwapOverrides({});
                  setDismissedQueryKey(null);
                  setQuery(nextVal);
                }}
                placeholder="Describe a goal..."
                className="w-full min-w-0 bg-transparent text-[15px] text-[#F4F7F5] placeholder:text-[#7E8D87] focus:outline-none"
              />

              {query.trim() && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8A9892] transition-colors hover:bg-white/[0.08] hover:text-[#F4F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={handleShuffleWorkflow}
                aria-label="Shuffle a $0 AI stack"
                className="group/hero inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-500 px-3.5 text-[13px] font-semibold whitespace-nowrap text-[#050A08] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_0_22px_-4px_rgba(16,185,129,0.65)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:from-emerald-300 hover:to-emerald-400 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 sm:h-11 sm:gap-2 sm:px-4"
              >
                <span
                  aria-hidden="true"
                  className="relative flex h-4.5 w-4.5 shrink-0 items-center justify-center"
                >
                  {mascotCelebrating && (
                    <span
                      key={`mascot-pulse-${mascotNonce}`}
                      className="ghost-ripple-emit pointer-events-none absolute inset-0 rounded-full border border-emerald-950/60"
                    />
                  )}
                  <GhostMascot
                    key={
                      mascotCelebrating ? `mascot-${mascotNonce}` : 'mascot-idle'
                    }
                    size={18}
                    idle={!mascotCelebrating}
                    lookX={isSearchFocused || query.length > 0 ? -2.0 : 0}
                    lookY={0}
                    className={
                      mascotCelebrating
                        ? 'ghost-bar-celebrate'
                        : 'transition-transform duration-200 group-hover/hero:scale-110'
                    }
                  />
                </span>
                <span className="hidden min-[360px]:inline">Shuffle</span>
              </button>
            </div>
          </form>

          {/* Symmetric 2x2 Goal Pills on Mobile (< 640px), Clean Single Row on Desktop */}
          <div className="mx-auto mt-3 grid max-w-2xl grid-cols-2 gap-2 sm:mt-3.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center">
            {INTENT_PILLS.map((intent) => {
              const isSelected =
                query.trim().toLowerCase() === intent.toLowerCase();
              return (
                <button
                  key={intent}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleIntentSelect(intent)}
                  className={`inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center rounded-full border px-3 py-1 text-[12.5px] font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:min-h-[34px] sm:w-auto sm:px-3.5 sm:text-xs ${
                    isSelected
                      ? 'border-[#10B981]/45 bg-[#10B981]/[0.18] text-[#F4F7F5]'
                      : 'border-white/[0.08] bg-white/[0.03] text-[#9BA8A2] hover:border-white/[0.16] hover:text-[#F4F7F5]'
                  }`}
                >
                  {intent}
                </button>
              );
            })}
          </div>

          {/* Active Loadout Card sits directly beneath (pre-loaded on mount with Today's $0 Loadout) */}
          {activeLoadout && (
            <LoadoutCard
              key={activeLoadout.id}
              loadout={activeLoadout}
              isStackSaved={isWorkflowStackSaved}
              onShuffleAgain={handleShuffleWorkflow}
              onClose={handleCloseLoadout}
              onSwapStep={handleSwapLoadoutStep}
              onCopyPrompt={handleCopyText}
              onShareLoadout={handleShareLoadout}
              onToggleSaveStack={handleToggleWorkflowStack}
              onLaunchTool={handleLaunchTool}
            />
          )}
          <p className="sr-only">Last audited {formattedAuditDate}.</p>
        </section>

        {/* 2. Scroll-State Adaptive Command Dock + Compact 2-Col Mobile / 4-Col Desktop Bento Directory */}
        <section
          aria-label="Free AI tool directory"
          className="mx-auto max-w-6xl space-y-5"
        >
          {/* Scroll-State Adaptive Sticky Command Dock */}
          <div
            ref={dockRef}
            data-stuck={isDockStuck ? 'true' : 'false'}
            className="command-dock-sticky -mx-4 px-4 pt-1 sm:-mx-6 sm:px-6"
          >
            <div className="command-dock-surface squircle-card squircle-2xl px-2.5 sm:px-3">
              {/* Row 1: Frosted Segmented Category Capsule Track with Tabular Counts */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] md:[mask-image:none]">
                <nav
                  aria-label="Filter tools by category"
                  className="squircle-card squircle-2xl flex shrink-0 items-center gap-1 border border-white/10 bg-white/[0.03] p-1"
                >
                  {CATEGORY_FILTERS.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    const count = categoryCounts[cat.id];
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleCategorySelect(cat.id)}
                        className={`optical-pill optical-trim inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 sm:px-3.5 sm:text-[13px] ${
                          isActive
                            ? 'border border-emerald-400/35 bg-[#10B981]/[0.18] text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_18px_-6px_rgba(16,185,129,0.55)]'
                            : 'border border-transparent text-[#8FA199] hover:bg-white/[0.05] hover:text-[#F4F7F5]'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span
                          className={`font-mono text-[10.5px] tabular-nums ${
                            isActive ? 'text-emerald-200' : 'text-[#6E7D77]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                <span className="ml-auto hidden shrink-0 pl-3 pr-1 font-mono text-[11px] tabular-nums text-[#7E8E88] md:inline">
                  {filteredModels.length}{' '}
                  {filteredModels.length === 1 ? 'tool' : 'tools'}
                </span>
              </div>

              {/* Row 2: Secondary Hardware Toggle Sub-Strip */}
              <div
                role="group"
                aria-label="Quick access filters"
                className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-2"
              >
                <button
                  type="button"
                  aria-pressed={noSignupOnly}
                  onClick={handleToggleNoSignup}
                  className={`optical-pill optical-trim inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                    noSignupOnly
                      ? 'border-emerald-400/50 bg-[#10B981]/[0.18] text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_14px_-6px_rgba(16,185,129,0.55)]'
                      : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/40 hover:text-[#F4F7F5]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full transition-all ${
                      noSignupOnly
                        ? 'bg-emerald-300 shadow-[0_0_8px_#34D399]'
                        : 'bg-white/20'
                    }`}
                  />
                  <Zap
                    className={`h-3 w-3 ${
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
                  className={`optical-pill optical-trim inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                    runsLocallyOnly
                      ? 'border-emerald-400/50 bg-[#10B981]/[0.18] text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_14px_-6px_rgba(16,185,129,0.55)]'
                      : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/40 hover:text-[#F4F7F5]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full transition-all ${
                      runsLocallyOnly
                        ? 'bg-emerald-300 shadow-[0_0_8px_#34D399]'
                        : 'bg-white/20'
                    }`}
                  />
                  <Lock
                    className={`h-3 w-3 ${
                      runsLocallyOnly ? 'text-emerald-300' : 'text-emerald-400/90'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Local</span>
                </button>

                {savedCount > 0 && (
                  <button
                    type="button"
                    aria-pressed={savedOnly}
                    onClick={handleToggleSavedOnly}
                    className={`optical-pill optical-trim inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                      savedOnly
                        ? 'border-amber-400/50 bg-amber-400/[0.16] text-amber-100'
                        : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5D0] hover:border-amber-400/40 hover:text-[#F4F7F5]'
                    }`}
                  >
                    <Star
                      className={`h-3 w-3 ${
                        savedOnly
                          ? 'fill-amber-300 text-amber-300'
                          : 'text-amber-300/90'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">Saved ({savedCount})</span>
                  </button>
                )}

                <span className="ml-auto font-mono text-[10.5px] tabular-nums text-[#7E8E88] md:hidden">
                  {filteredModels.length} shown
                </span>
              </div>
            </div>
          </div>

          {/* Compact 2-Column Mobile / 3-Col Tablet / 4-Col Desktop Bento Grid */}
          <div ref={directoryGridRef} className="scroll-mt-28 space-y-6">
            {visibleModels.length > 0 ? (
              <>
                <div
                  key={`bento-${activeCategory}-${noSignupOnly}-${runsLocallyOnly}-${savedOnly}`}
                  className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4"
                >
                  {visibleModels.map((model) => (
                    <ToolCard
                      key={model.id}
                      model={model}
                      onLaunch={handleLaunchTool}
                      onAddToStack={handleAddToolToLoadout}
                    />
                  ))}
                </div>

                {/* Clean Load More pill replacing clunky numbered pagination */}
                <div className="flex flex-col items-center gap-2 pt-2">
                  {remainingCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0F1412]/80 px-6 py-2.5 text-sm font-medium tabular-nums text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-emerald-400/45 hover:bg-[#141B18] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                    >
                      <span>Load More Tools ({remainingCount} remaining)</span>
                    </button>
                  ) : (
                    <p className="text-xs tabular-nums text-[#788881]">
                      Showing all {filteredModels.length} verified $0 tools
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0F1412]/60 px-6 py-16 text-center backdrop-blur-xl">
                <p className="text-sm text-[#8FA199]">
                  No tools matched your search or filter.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full border border-[#10B981]/35 bg-[#10B981]/[0.14] px-5 py-2 text-xs font-medium text-[#F4F7F5] transition-colors hover:bg-[#10B981]/[0.22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70"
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
      className="relative min-h-screen bg-[#090C0B] text-[#F4F7F5]"
    >
      {/* Full-bleed unclipped ambient radial glow + subtle centered orbital radar */}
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

      <main className="relative z-10 px-4 pb-10 pt-3 sm:px-6 sm:pt-8">
        {renderPage()}
      </main>

      {/* Refined Minimal Signature Footer */}
      <Footer
        lastChecked={dataset.lastChecked}
        verifiedCount={dataset.models.length}
      />

      {/* Saved Loadouts Slide-Over Drawer */}
      <SavedLoadoutsDrawer
        open={savedDrawerOpen}
        loadouts={savedLoadouts}
        allModels={dataset.models}
        onClose={() => setSavedDrawerOpen(false)}
        onLoad={handleLoadSavedLoadout}
        onDelete={handleDeleteSavedLoadout}
      />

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
