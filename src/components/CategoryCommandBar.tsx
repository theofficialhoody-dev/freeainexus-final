import {
  Check,
  ChevronDown,
  Code2,
  GitBranch,
  Image,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Music,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { triggerHaptic } from '../utils/motion';

export type CategoryFilterId =
  | 'all'
  | 'beginner'
  | 'write'
  | 'code'
  | 'images'
  | 'audio';

interface CategoryMeta {
  id: CategoryFilterId;
  label: string;
  tileLabel: string;
  description: string;
  icon: typeof LayoutGrid;
}

export const CATEGORY_OPTIONS: CategoryMeta[] = [
  {
    id: 'all',
    label: 'All Categories',
    tileLabel: 'All Categories',
    description: 'Every verified $0 tool',
    icon: LayoutGrid,
  },
  {
    id: 'beginner',
    label: 'Beginner',
    tileLabel: 'Beginner Picks',
    description: 'Fastest zero-setup wins',
    icon: Sparkles,
  },
  {
    id: 'write',
    label: 'Write & Research',
    tileLabel: 'Write & Research',
    description: 'Chat, PDFs & cited answers',
    icon: MessageSquare,
  },
  {
    id: 'code',
    label: 'Code & Agents',
    tileLabel: 'Code & Agents',
    description: 'IDEs, APIs & workflows',
    icon: Code2,
  },
  {
    id: 'images',
    label: 'Images & Video',
    tileLabel: 'Images & Video',
    description: 'Art, design, motion & 4K',
    icon: Image,
  },
  {
    id: 'audio',
    label: 'Music & Audio',
    tileLabel: 'Music & Audio',
    description: 'Songs, voice & cleanup',
    icon: Music,
  },
];

export interface ExtraFilterCounts {
  noSignup: number;
  local: number;
  newTools: number;
  openSource: number;
  freeApi: number;
}

interface CategoryCommandBarProps {
  activeCategory: CategoryFilterId;
  counts: Record<CategoryFilterId, number>;
  filterCounts: ExtraFilterCounts;
  noSignupOnly: boolean;
  runsLocallyOnly: boolean;
  newOnly: boolean;
  openSourceOnly: boolean;
  freeApiOnly: boolean;
  viewMode: 'cards' | 'dense';
  onSelectCategory: (id: CategoryFilterId) => void;
  onToggleNoSignup: () => void;
  onToggleLocal: () => void;
  onToggleNew: () => void;
  onToggleOpenSource: () => void;
  onToggleFreeApi: () => void;
  onChangeViewMode: (mode: 'cards' | 'dense') => void;
  onResetFilters: () => void;
}

export function CategoryCommandBar({
  activeCategory,
  counts,
  filterCounts,
  noSignupOnly,
  runsLocallyOnly,
  newOnly,
  openSourceOnly,
  freeApiOnly,
  viewMode,
  onSelectCategory,
  onToggleNoSignup,
  onToggleLocal,
  onToggleNew,
  onToggleOpenSource,
  onToggleFreeApi,
  onChangeViewMode,
  onResetFilters,
}: CategoryCommandBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeMeta =
    CATEGORY_OPTIONS.find((opt) => opt.id === activeCategory) ||
    CATEGORY_OPTIONS[0];
  const ActiveIcon = activeMeta.icon;
  const activeFilterCount =
    (noSignupOnly ? 1 : 0) +
    (runsLocallyOnly ? 1 : 0) +
    (newOnly ? 1 : 0) +
    (openSourceOnly ? 1 : 0) +
    (freeApiOnly ? 1 : 0);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  return (
    <div className="space-y-3">
      {/* Unified Two-Control + Compact View Toggle Bar */}
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
        {/* 1. Category Trigger Pill */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            setSheetOpen(true);
          }}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          className="nexus-liquid-nav nexus-tactile squircle-card squircle-2xl flex h-11 min-w-0 cursor-pointer items-center justify-between gap-2 px-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <ActiveIcon
              className="h-4 w-4 shrink-0 text-emerald-300"
              aria-hidden="true"
            />
            <span className="truncate font-display text-[13.5px] font-semibold tracking-[-0.015em] text-[#F4F7F5]">
              {activeMeta.label}
            </span>
            <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-[#8FA199]">
              · {counts[activeCategory]}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#8FA199] transition-transform duration-200 ${
              sheetOpen ? 'rotate-180 text-emerald-300' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {/* 2. Filter Drawer Pill (Sliders icon + active count dot) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            setFiltersOpen((prev) => !prev);
          }}
          aria-expanded={filtersOpen}
          aria-label={
            activeFilterCount > 0
              ? `Filters (${activeFilterCount} active)`
              : 'Toggle filters'
          }
          className={`nexus-tactile relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
            filtersOpen || activeFilterCount > 0
              ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-200'
              : 'nexus-liquid-nav text-[#CBD5D0] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {activeFilterCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#10B981] px-1 font-mono text-[10px] font-bold tabular-nums text-[#050807] shadow-[0_0_8px_rgba(16,185,129,0.7)]"
            >
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* 3. Compact Grid | List View Toggle */}
        <div
          role="group"
          aria-label="Directory view mode"
          className="nexus-liquid-nav inline-flex h-11 shrink-0 items-center rounded-2xl p-1"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'cards'}
            aria-label="Card grid view"
            title="Cards"
            onClick={() => {
              triggerHaptic();
              onChangeViewMode('cards');
            }}
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              viewMode === 'cards'
                ? 'liquid-emerald-glass border border-emerald-400/40 text-emerald-200'
                : 'border border-transparent text-[#8FA199] hover:text-[#F4F7F5]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'dense'}
            aria-label="Dense list view"
            title="Dense List"
            onClick={() => {
              triggerHaptic();
              onChangeViewMode('dense');
            }}
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              viewMode === 'dense'
                ? 'liquid-emerald-glass border border-emerald-400/40 text-emerald-200'
                : 'border border-transparent text-[#8FA199] hover:text-[#F4F7F5]'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Inline Collapsible Liquid Glass Filter Drawer (No Sign-Up, Local, New, Open Source, Free API) */}
      {filtersOpen && (
        <div className="nexus-liquid-nav squircle-card squircle-2xl flex flex-wrap items-center gap-2 p-3">
          <button
            type="button"
            aria-pressed={noSignupOnly}
            onClick={() => {
              triggerHaptic();
              onToggleNoSignup();
            }}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              noSignupOnly
                ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-100'
                : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:text-white'
            }`}
          >
            <Zap
              className={`h-3.5 w-3.5 shrink-0 ${
                noSignupOnly ? 'text-emerald-300' : 'text-[#10B981]'
              }`}
              aria-hidden="true"
            />
            <span>No Sign-Up</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#8FA199]">
              {filterCounts.noSignup}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={runsLocallyOnly}
            onClick={() => {
              triggerHaptic();
              onToggleLocal();
            }}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              runsLocallyOnly
                ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-100'
                : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:text-white'
            }`}
          >
            <Lock
              className={`h-3.5 w-3.5 shrink-0 ${
                runsLocallyOnly ? 'text-emerald-300' : 'text-emerald-400/90'
              }`}
              aria-hidden="true"
            />
            <span>Local</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#8FA199]">
              {filterCounts.local}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={newOnly}
            onClick={() => {
              triggerHaptic();
              onToggleNew();
            }}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              newOnly
                ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-100'
                : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:text-white'
            }`}
          >
            <Sparkles
              className={`h-3.5 w-3.5 shrink-0 ${
                newOnly ? 'text-emerald-300' : 'text-teal-300'
              }`}
              aria-hidden="true"
            />
            <span>New</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#8FA199]">
              {filterCounts.newTools}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={openSourceOnly}
            onClick={() => {
              triggerHaptic();
              onToggleOpenSource();
            }}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              openSourceOnly
                ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-100'
                : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:text-white'
            }`}
          >
            <GitBranch
              className={`h-3.5 w-3.5 shrink-0 ${
                openSourceOnly ? 'text-emerald-300' : 'text-sky-300'
              }`}
              aria-hidden="true"
            />
            <span>Open Source</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#8FA199]">
              {filterCounts.openSource}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={freeApiOnly}
            onClick={() => {
              triggerHaptic();
              onToggleFreeApi();
            }}
            className={`nexus-tactile optical-pill optical-trim inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
              freeApiOnly
                ? 'liquid-emerald-glass border-emerald-400/45 text-emerald-100'
                : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:text-white'
            }`}
          >
            <KeyRound
              className={`h-3.5 w-3.5 shrink-0 ${
                freeApiOnly ? 'text-emerald-300' : 'text-amber-300'
              }`}
              aria-hidden="true"
            />
            <span>Free API</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#8FA199]">
              {filterCounts.freeApi}
            </span>
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onResetFilters();
              }}
              className="ml-auto inline-flex h-9 cursor-pointer items-center rounded-full px-3 text-[12px] font-medium text-[#9BA8A2] transition-colors hover:text-[#F4F7F5]"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Smoked-Glass 2-Column Category Grid Sheet */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose a tool category"
        >
          <div
            aria-hidden="true"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <div className="nexus-liquid-nav sheet-spring sheet-lock squircle-sheet squircle-card relative z-10 w-full max-w-lg px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3 sm:rounded-3xl sm:p-5">
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden"
              aria-hidden="true"
            />

            <div className="mb-4 flex items-center justify-between gap-3 px-0.5">
              <div>
                <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#F4F7F5]">
                  Choose Category
                </h2>
                <p className="text-[12px] text-[#8FA199]">
                  {counts.all} verified $0 tools across 6 views
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close category picker"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#CBD5D0] transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CATEGORY_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = activeCategory === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      triggerHaptic();
                      onSelectCategory(option.id);
                      setSheetOpen(false);
                    }}
                    className={`nexus-tactile squircle-card squircle-2xl flex cursor-pointer flex-col items-start gap-2 border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isSelected
                        ? 'liquid-emerald-glass border-emerald-400/45 text-[#F4F7F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                        : 'nexus-machined-slab text-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${
                          isSelected
                            ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                            : 'border-white/[0.08] bg-[#0B0F0E] text-[#9BA8A2]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11.5px] font-semibold tabular-nums text-[#8FA199]">
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 text-emerald-300"
                            aria-hidden="true"
                          />
                        )}
                        <span className={isSelected ? 'text-emerald-200' : ''}>
                          {counts[option.id]}
                        </span>
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span className="block font-display text-[13.5px] font-semibold leading-tight tracking-[-0.015em] text-[#F4F7F5]">
                        {option.tileLabel}
                      </span>
                      <span className="pretty-copy mt-0.5 block text-[11px] leading-snug text-[#8FA199]">
                        {option.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
