import { Check, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientRadarField } from './components/AmbientRadarField';
import { AppTabId, BottomAppBar } from './components/BottomAppBar';
import { GhostMascot } from './components/BrandLogo';
import {
  CategoryCommandBar,
  CategoryFilterId,
} from './components/CategoryCommandBar';
import { DenseToolRow } from './components/DenseToolRow';
import { FloatingHelmBuddy } from './components/FloatingHelmBuddy';
import { Footer } from './components/Footer';
import { HelmMood } from './components/HelmBuddy';
import { LoadoutCard } from './components/LoadoutCard';
import { RateLimitRescue } from './components/RateLimitRescue';
import { SavedView } from './components/SavedView';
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
import { runScopedViewTransition, triggerHaptic } from './utils/motion';
import { normalizePathname } from './utils/navigation';
import { isWebReady, routeModels } from './utils/router';
import { applyDocumentMeta, getRouteMeta, getToolBySlug } from './utils/seo';
import {
  getStepRequiredCapabilities,
  modelHasAnyCapability,
} from './utils/toolCapabilities';
import {
  hasFreeApiTool,
  isNewTool,
  isOpenSourceTool,
} from './utils/toolTrust';

const dataset = rawModelsData as RadarDataset;

const INITIAL_VISIBLE_TOOLS = 12;
const INITIAL_DENSE_TOOLS = 24;
const LOAD_MORE_STEP = 16;

const INTENT_PILLS = [
  'Summarize a PDF',
  'Make an Image',
  'Write Code',
  'Private Chat',
] as const;

const CATEGORY_AMBIENT_GLOW: Record<CategoryFilterId, string> = {
  all: 'rgba(16,185,129,0.12)',
  beginner: 'rgba(16,185,129,0.15)',
  write: 'rgba(20,184,166,0.14)',
  code: 'rgba(16,185,129,0.16)',
  images: 'rgba(52,211,153,0.14)',
  audio: 'rgba(110,231,183,0.13)',
};

const HELM_DEFAULT_WHISPER = 'Tap any [chip] to customize before copying';

const HELM_TAB_TIPS: Record<AppTabId, string> = {
  build: 'Tip: Tap Shuffle or any [chip] to customize your $0 combo',
  rescue: 'Tip: DeepSeek & Duck.ai have zero message caps',
  index: 'Tip: Toggle No Sign-Up for instant zero-login tools',
  saved: 'Tip: Tap Share on any stack for an instant ?stack= link',
};

const HELM_FLOATING_TIPS: Record<AppTabId, string[]> = {
  build: [
    'Blocked on Claude? Check Rescue →',
    'Tap me for a surprise $0 stack!',
    'Swap any step with ↻ to re-roll',
  ],
  rescue: [
    'DeepSeek & Duck.ai have zero message caps',
    'Tap + Build to load a backup into Build →',
  ],
  index: [
    'Toggle No Sign-Up for instant zero-login tools',
    'Tap + Stack on any card to swap it in →',
  ],
  saved: [
    'Tap Share for an instant ?stack= link →',
    'Tap me for a surprise $0 stack!',
  ],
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
  const [activeTab, setActiveTab] = useState<AppTabId>('build');
  const [viewMode, setViewMode] = useState<'cards' | 'dense'>('cards');
  const [activeCategory, setActiveCategory] = useState<CategoryFilterId>('all');
  const [noSignupOnly, setNoSignupOnly] = useState(false);
  const [runsLocallyOnly, setRunsLocallyOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [freeApiOnly, setFreeApiOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_TOOLS);
  const [sonarPulse, setSonarPulse] = useState(false);
  const [sonarShockwave, setSonarShockwave] = useState(false);
  const [shockwaveNonce, setShockwaveNonce] = useState(0);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [mascotCelebrating, setMascotCelebrating] = useState(false);
  const [mascotNonce, setMascotNonce] = useState(0);
  const [helmMood, setHelmMood] = useState<HelmMood>('idle');
  const [helmStatusText, setHelmStatusText] = useState<string>(HELM_DEFAULT_WHISPER);
  const [helmDashNonce, setHelmDashNonce] = useState(0);
  const [helmBubbleText, setHelmBubbleText] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const { trackLaunch } = useLiveMetrics();
  const {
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
  const loadoutCardRef = useRef<HTMLDivElement>(null);
  const directoryGridRef = useRef<HTMLDivElement>(null);
  const nextInjectSlotRef = useRef<number>(2);
  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const shockwaveTimerRef = useRef<number | null>(null);
  const mascotTimerRef = useRef<number | null>(null);
  const helmTimerRef = useRef<number | null>(null);
  const helmBubbleTimerRef = useRef<number | null>(null);
  const helmTipIdxRef = useRef<number>(0);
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

  const showHelmBubble = (message: string) => {
    setHelmBubbleText(message);
    if (helmBubbleTimerRef.current) {
      window.clearTimeout(helmBubbleTimerRef.current);
    }
    helmBubbleTimerRef.current = window.setTimeout(() => {
      setHelmBubbleText(null);
    }, 3200);
  };

  const triggerHelmMood = (
    mood: HelmMood,
    statusText: string,
    durationMs: number,
    bubbleMessage?: string
  ) => {
    if (mood === 'shuffling') {
      setHelmDashNonce((prev) => prev + 1);
    }
    setHelmMood(mood);
    setHelmStatusText(statusText);
    if (bubbleMessage) {
      showHelmBubble(bubbleMessage);
    }
    if (helmTimerRef.current) {
      window.clearTimeout(helmTimerRef.current);
    }
    helmTimerRef.current = window.setTimeout(() => {
      setHelmMood('idle');
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (helmTimerRef.current) window.clearTimeout(helmTimerRef.current);
      if (helmBubbleTimerRef.current) {
        window.clearTimeout(helmBubbleTimerRef.current);
      }
    };
  }, []);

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
    setVisibleCount(
      viewMode === 'dense' ? INITIAL_DENSE_TOOLS : INITIAL_VISIBLE_TOOLS
    );
  }, [
    query,
    activeCategory,
    noSignupOnly,
    runsLocallyOnly,
    newOnly,
    openSourceOnly,
    freeApiOnly,
    viewMode,
  ]);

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
      if (newOnly && !isNewTool(model)) {
        return false;
      }
      if (openSourceOnly && !isOpenSourceTool(model)) {
        return false;
      }
      if (freeApiOnly && !hasFreeApiTool(model)) {
        return false;
      }
      return true;
    });

    if (
      (activeCategory === 'all' || activeCategory === 'beginner') &&
      !noSignupOnly &&
      !runsLocallyOnly &&
      !newOnly &&
      !openSourceOnly &&
      !freeApiOnly &&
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
    newOnly,
    openSourceOnly,
    freeApiOnly,
    query,
  ]);

  const isRadarFiltered =
    activeCategory !== 'all' ||
    noSignupOnly ||
    runsLocallyOnly ||
    newOnly ||
    openSourceOnly ||
    freeApiOnly ||
    Boolean(query.trim());

  const highlightedRadarIds = useMemo(
    () => new Set(filteredModels.map((m) => m.id)),
    [filteredModels]
  );

  const beaconRadarIds = useMemo(
    () => new Set((activeLoadout?.steps || []).map((step) => step.model.id)),
    [activeLoadout]
  );

  const ambientGlow = CATEGORY_AMBIENT_GLOW[activeCategory];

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
    newOnly ||
    openSourceOnly ||
    freeApiOnly;

  const resetAllFilters = () => {
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setQuery('');
    setActiveCategory('all');
    setNoSignupOnly(false);
    setRunsLocallyOnly(false);
    setNewOnly(false);
    setOpenSourceOnly(false);
    setFreeApiOnly(false);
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

  const handleToggleNew = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setNewOnly((prev) => !prev);
  };

  const handleToggleOpenSource = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setOpenSourceOnly((prev) => !prev);
  };

  const handleToggleFreeApi = () => {
    setQuery('');
    setActiveWorkflow(null);
    setSharedStackState(null);
    setSwapOverrides({});
    setDismissedQueryKey(null);
    setFreeApiOnly((prev) => !prev);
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
      triggerHelmMood(
        'celebrate',
        'Copied & locked in — paste into Step 1!',
        650,
        'Saved! Ready to launch anytime →'
      );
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
    setActiveTab('build');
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
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
    triggerHaptic();
    const nextId = getNextSwapToolId(
      currentStep.model,
      dataset.models,
      otherIds,
      currentStep.role
    );
    if (nextId === currentStep.model.id) {
      showToast(
        `${currentStep.model.name} is the only verified $0 tool for "${currentStep.role}".`
      );
      return;
    }
    const nextModel = dataset.models.find((m) => m.id === nextId);
    runScopedViewTransition(loadoutCardRef.current, () => {
      setSwapOverrides((prev) => ({ ...prev, [stepIndex]: nextId }));
    });
    if (nextModel) {
      triggerHelmMood(
        'shuffling',
        'Dealt a fresh $0 combo — ready to launch',
        680,
        `Swapped in ${nextModel.name}!`
      );
      showToast(`Swapped Step ${stepIndex + 1} to ${nextModel.name}.`);
    }
  };

  const handleShuffleWorkflow = () => {
    triggerHaptic();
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
    runScopedViewTransition(loadoutCardRef.current, () => {
      setQuery('');
      setSharedStackState(null);
      setDismissedQueryKey(null);
      setSwapOverrides({});
      setWorkflowSource('shuffle');
      setActiveWorkflow(next);
    });
    triggerSonarPulse();
    triggerSonarShockwave();
    triggerMascotCelebrate();
    triggerHelmMood(
      'shuffling',
      'Dealt a fresh $0 combo — ready to launch',
      680,
      `Dealt a $0 ${next.label} stack!`
    );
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
    triggerHelmMood(
      'celebrate',
      'Copied & locked in — paste into Step 1!',
      650,
      'Copied! Paste into Step 1 →'
    );
    showToast(customToast || 'Copied. Ready to paste.');
  };

  const handleLaunchTool = (model: RadarModel) => {
    trackLaunch();
    showToast(`Opening ${model.name}...`);
  };

  const navigateHomeClient = () => {
    if (typeof window !== 'undefined' && currentPath !== '/') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleSelectAppTab = (tab: AppTabId) => {
    navigateHomeClient();
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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
      newTools: m.filter((item) => isNewTool(item)).length,
      openSource: m.filter((item) => isOpenSourceTool(item)).length,
      freeApi: m.filter((item) => hasFreeApiTool(item)).length,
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
      triggerHelmMood(
        'celebrate',
        'Copied & locked in — paste into Step 1!',
        650
      );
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

    const compatibleSlot = activeLoadout.steps.findIndex((step) => {
      const req = getStepRequiredCapabilities(step.role, step.model);
      return modelHasAnyCapability(model, req);
    });
    const slot =
      compatibleSlot !== -1
        ? compatibleSlot
        : Math.min(nextInjectSlotRef.current, activeLoadout.steps.length - 1);
    setSwapOverrides((prev) => ({ ...prev, [slot]: model.id }));
    nextInjectSlotRef.current = slot <= 0 ? activeLoadout.steps.length - 1 : slot - 1;
    triggerSonarPulse();
    triggerMascotCelebrate();
    triggerHelmMood(
      'celebrate',
      'Copied & locked in — paste into Step 1!',
      650
    );
    showToast(`Added ${model.name} to Step ${slot + 1} of your loadout.`);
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
          onAddToLoadout={handleAddToolToLoadout}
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

    // Dedicated Rescue Tab View
    if (activeTab === 'rescue') {
      return (
        <RateLimitRescue
          allModels={dataset.models}
          onBackToBuild={() => handleSelectAppTab('build')}
          onLaunchTool={handleLaunchTool}
          onAddToBuild={(model) => {
            handleAddToolToLoadout(model);
            handleSelectAppTab('build');
          }}
        />
      );
    }

    // Dedicated Saved (X) Tab View
    if (activeTab === 'saved') {
      return (
        <SavedView
          loadouts={savedLoadouts}
          allModels={dataset.models}
          onLoad={handleLoadSavedLoadout}
          onShare={handleShareLoadout}
          onDelete={handleDeleteSavedLoadout}
          onGoToBuild={() => handleSelectAppTab('build')}
          onSaveStarter={(blueprint) => {
            saveLoadout(blueprint);
            saveMany(blueprint.toolIds);
            triggerMascotCelebrate();
            showToast(`Saved "${blueprint.label}" to your stacks.`);
          }}
        />
      );
    }

    // Dedicated Index (76) Tab View — Category Trigger + 2-Column Category Grid Sheet + Cards/Dense Toggle
    if (activeTab === 'index') {
      return (
        <section
          aria-label="Free AI tool directory"
          className="mx-auto flex max-w-6xl flex-col gap-6 pt-2"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.028em] text-[#F4F7F5] sm:text-[32px]">
                Tool Index
              </h1>
              <p className="mt-1 text-[13px] tabular-nums text-[#8FA199]">
                {filteredModels.length} of {dataset.models.length} verified $0
                tools shown
              </p>
            </div>
          </div>

          <CategoryCommandBar
            activeCategory={activeCategory}
            counts={categoryCounts}
            filterCounts={{
              noSignup: categoryCounts.noSignup,
              local: categoryCounts.local,
              newTools: categoryCounts.newTools,
              openSource: categoryCounts.openSource,
              freeApi: categoryCounts.freeApi,
            }}
            noSignupOnly={noSignupOnly}
            runsLocallyOnly={runsLocallyOnly}
            newOnly={newOnly}
            openSourceOnly={openSourceOnly}
            freeApiOnly={freeApiOnly}
            viewMode={viewMode}
            onSelectCategory={handleCategorySelect}
            onToggleNoSignup={handleToggleNoSignup}
            onToggleLocal={handleToggleRunsLocally}
            onToggleNew={handleToggleNew}
            onToggleOpenSource={handleToggleOpenSource}
            onToggleFreeApi={handleToggleFreeApi}
            onChangeViewMode={setViewMode}
            onResetFilters={resetAllFilters}
          />

          <div ref={directoryGridRef} className="space-y-6">
            {visibleModels.length > 0 ? (
              <>
                {viewMode === 'cards' ? (
                  <div
                    key={`bento-${activeCategory}-${noSignupOnly}-${runsLocallyOnly}-${newOnly}-${openSourceOnly}-${freeApiOnly}`}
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
                ) : (
                  <div
                    key={`dense-${activeCategory}-${noSignupOnly}-${runsLocallyOnly}`}
                    className="nexus-machined-slab squircle-card squircle-2xl divide-y divide-white/[0.06] overflow-hidden"
                  >
                    {visibleModels.map((model) => (
                      <DenseToolRow
                        key={model.id}
                        model={model}
                        onLaunch={handleLaunchTool}
                        onAddToStack={handleAddToolToLoadout}
                      />
                    ))}
                  </div>
                )}

                <div className="flex flex-col items-center gap-2 pt-2">
                  {remainingCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#111614] px-6 py-2.5 text-sm font-medium tabular-nums text-[#F4F7F5] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] transition-all duration-200 hover:border-emerald-400/45 hover:bg-[#151C19] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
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
              <div className="nexus-machined-slab squircle-card squircle-2xl px-6 py-16 text-center">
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
      );
    }

    // Default Build View — Zero-Scroll Mobile Hero + Focus-Activated Command Palette
    return (
      <section
        aria-label="Build a free AI loadout or search verified tools"
        className="mx-auto flex max-w-3xl flex-col gap-3 pt-1 text-center sm:gap-5 sm:pt-4"
      >
        <h1 className="mx-auto max-w-2xl font-display text-[31px] font-extrabold leading-[1.08] tracking-[-0.035em] text-[#F5F8F6] sm:text-4xl">
          Build anything for{' '}
          <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            $0.
          </span>
        </h1>

        <div className="flex flex-col gap-2">
          {/* Single Unified Liquid Glass Command Pill + Focus-Activated Command Palette */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative z-30 mx-auto w-full max-w-2xl"
          >
            {sonarShockwave && (
              <span
                key={`stage-sonar-${shockwaveNonce}`}
                aria-hidden="true"
                className="sonar-thin-ring pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[180px] w-[180px] rounded-full border border-emerald-400/65"
              />
            )}
            <div className="nexus-cockpit-input flex h-[48px] items-center gap-2 rounded-full pl-3.5 pr-1.5 sm:h-[54px] sm:gap-2.5 sm:pl-4">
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
                className="w-full min-w-0 bg-transparent text-[14.5px] text-[#F4F7F5] placeholder:text-[#7E8D87] focus:outline-none sm:text-[15px]"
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
                className="nexus-tactile group/hero inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-3 text-[12.5px] font-semibold whitespace-nowrap text-emerald-300 hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:h-10 sm:gap-2 sm:px-4 sm:text-[13px]"
              >
                <span
                  aria-hidden="true"
                  className="relative flex h-4 w-4 shrink-0 items-center justify-center sm:h-4.5 sm:w-4.5"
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
                    size={17}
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

            {/* Focus-Activated Floating Command Palette Dropdown */}
            {isSearchFocused && (
              <div
                role="listbox"
                aria-label="Quick goal presets"
                className="nexus-liquid-nav absolute inset-x-0 top-full z-40 mt-2 rounded-2xl p-2 text-left"
              >
                <p className="px-2 pb-1.5 pt-0.5 text-[10.5px] font-medium uppercase tracking-wider text-[#8FA199]">
                  Quick Goals
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {INTENT_PILLS.map((intent) => {
                    const isSelected =
                      query.trim().toLowerCase() === intent.toLowerCase();
                    return (
                      <button
                        key={intent}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onPointerDown={(e) => {
                          e.preventDefault();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          triggerHaptic();
                          handleIntentSelect(intent);
                          setIsSearchFocused(false);
                          inputRef.current?.blur();
                        }}
                        className={`nexus-tactile inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-xl border px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/70 ${
                          isSelected
                            ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-100'
                            : 'border-white/[0.08] bg-white/[0.03] text-[#D7E0DC] hover:bg-emerald-500/[0.1] hover:text-white'
                        }`}
                      >
                        {intent}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Single 3-Step Loadout Card */}
        {activeLoadout && (
          <LoadoutCard
            cardRef={loadoutCardRef}
            loadout={activeLoadout}
            isStackSaved={isWorkflowStackSaved}
            helmMood={helmMood}
            helmStatusText={helmStatusText}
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
    );
  };

  const bottomBarActiveTab: AppTabId =
    currentPath === '/' ? activeTab : isToolRoute ? 'index' : 'build';

  return (
    <div
      id="top"
      className="nexus-canvas-bg relative flex min-h-screen flex-col pb-32 text-[#F4F7F5]"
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

      {/* Razor-Thin Top Header: Wordmark + Live Audit Telemetry Pill */}
      <TopNav
        brandName={dataset.brandName}
        currentPath={currentPath}
        verifiedCount={dataset.models.length}
        noSignupCount={categoryCounts.noSignup}
        localCount={categoryCounts.local}
        formattedAuditDate={formattedAuditDate}
        helmMood={helmMood}
        onHelmClick={() => {
          const tip = HELM_TAB_TIPS[bottomBarActiveTab] || HELM_TAB_TIPS.build;
          triggerHelmMood('celebrate', tip, 650);
          showToast(tip);
        }}
      />

      <main className="relative z-10 flex-1 px-4 pb-4 pt-1.5 sm:px-6 sm:pb-8 sm:pt-4">
        {renderPage()}
      </main>

      {/* Refined Minimal Signature Footer */}
      <Footer
        lastChecked={dataset.lastChecked}
        verifiedCount={dataset.models.length}
        showAuditPill={!(currentPath === '/' && activeTab === 'build')}
      />

      {/* Persistent 4-Tab Bottom App Bar */}
      <BottomAppBar
        activeTab={bottomBarActiveTab}
        verifiedCount={dataset.models.length}
        savedCount={savedLoadoutsCount}
        onSelectTab={handleSelectAppTab}
      />

      {/* Persistent Floating "Baby Yoda" Helm Buddy Companion */}
      <FloatingHelmBuddy
        mood={helmMood}
        dashNonce={helmDashNonce}
        bubbleText={helmBubbleText}
        onOrbClick={() => {
          const tips = HELM_FLOATING_TIPS[bottomBarActiveTab] || HELM_FLOATING_TIPS.build;
          const nextTip = tips[helmTipIdxRef.current % tips.length];
          helmTipIdxRef.current += 1;
          triggerHelmMood('celebrate', nextTip, 650, nextTip);
        }}
        onBubbleClick={() => {
          setHelmBubbleText(null);
          if (bottomBarActiveTab === 'rescue') {
            handleSelectAppTab('rescue');
          } else {
            handleSelectAppTab('build');
            handleShuffleWorkflow();
          }
        }}
      />

      {/* Minimal Liquid Glass Toast Notification positioned cleanly above Helm Buddy */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="nexus-liquid-nav fixed bottom-[134px] right-3.5 z-50 inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-[#F4F7F5] sm:right-5"
        >
          <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
          <span className="truncate">{toastText}</span>
        </div>
      )}
    </div>
  );
}
