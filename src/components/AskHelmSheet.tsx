import {
  ArrowUpRight,
  Copy,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { RadarModel } from '../types/radar';
import {
  HELM_STARTER_CHIPS,
  HelmAnswer,
  resolveHelmQuery,
} from '../utils/helmExpert';
import { DynamicLoadout } from '../utils/loadoutBuilder';
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { getToolSlug } from '../utils/seo';
import { GhostMascot } from './BrandLogo';

type SheetMood = 'idle' | 'scanning' | 'happy';

interface ChatTurn {
  id: string;
  role: 'user' | 'helm';
  text?: string;
  answer?: HelmAnswer;
}

interface AskHelmSheetProps {
  open: boolean;
  activeTab: 'build' | 'rescue' | 'index' | 'saved';
  models: RadarModel[];
  lastChecked: string;
  onClose: () => void;
  onLoadStack: (loadout: DynamicLoadout) => void;
  onAddToolToBuild: (model: RadarModel) => void;
  onOpenRescue: () => void;
  onOpenFilteredIndex: (filter: 'no-signup' | 'free-api') => void;
  onCopyPrompt: (text: string, customToast?: string) => Promise<void>;
  onLaunchTool: (model: RadarModel) => void;
  onMakeStackNoSignup?: () => void;
  onSimplifyPrompt?: () => void;
  onSurpriseCombo?: () => void;
  onAutoLaunchRescueBackup?: () => void;
}

const INTRO_TURN: ChatTurn = {
  id: 'helm-intro',
  role: 'helm',
  text: "Yo — I'm Helm. I know every cap, catch, and zero-login shortcut across all 76 audited $0 tools. Zero API keys, instant local answers.",
};

export function AskHelmSheet({
  open,
  activeTab,
  models,
  lastChecked,
  onClose,
  onLoadStack,
  onAddToolToBuild,
  onOpenRescue,
  onOpenFilteredIndex,
  onCopyPrompt,
  onLaunchTool,
  onMakeStackNoSignup,
  onSimplifyPrompt,
  onSurpriseCombo,
  onAutoLaunchRescueBackup,
}: AskHelmSheetProps) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([INTRO_TURN]);
  const [sheetMood, setSheetMood] = useState<SheetMood>('idle');
  const [copiedStackId, setCopiedStackId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const moodTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, open]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const flashMood = (mood: SheetMood, ms: number) => {
    setSheetMood(mood);
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setSheetMood('idle'), ms);
  };

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    triggerHaptic();
    flashMood('scanning', 360);
    const answer = resolveHelmQuery(trimmed, models, lastChecked);
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: answer.id, role: 'helm', answer },
    ]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  const handleCopyStackPrompt = async (loadout: DynamicLoadout) => {
    triggerHaptic();
    flashMood('happy', 850);
    const cleanPrompt = loadout.starterPrompt
      .replace(/\s*\(Stack:[^)]+\)\.?[\s\n]*$/i, '')
      .trim();
    await onCopyPrompt(cleanPrompt, `Copied prompt for "${loadout.label}".`);
    setCopiedStackId(loadout.id);
    window.setTimeout(() => {
      setCopiedStackId((curr) => (curr === loadout.id ? null : curr));
    }, 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Helm site expert"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close Ask Helm sheet"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[6px]"
      />

      {/* Smoked-Glass Bottom Sheet */}
      <div className="nexus-liquid-nav sheet-lock saved-drawer-enter relative z-10 flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-emerald-400/20 shadow-[0_-18px_60px_rgba(0,0,0,0.75)] sm:max-h-[78dvh] sm:rounded-[28px]">
        {/* Top Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="nexus-liquid-nav inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-emerald-400/50 shadow-[0_8px_24px_rgba(16,185,129,0.28)]">
              <GhostMascot
                size={24}
                idle={sheetMood === 'idle'}
                hopping={sheetMood === 'scanning'}
                celebrating={sheetMood === 'happy'}
              />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.02em] text-[#F4F7F5]">
                  Ask Helm Lens
                </h2>
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300">
                  Local
                </span>
              </div>
              <p className="truncate text-[11px] text-[#8FA199]">
                Expert on {models.length} verified $0 tools · Zero API key
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Helm"
            className="nexus-tactile inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Conversation Area */}
        <div
          ref={scrollRef}
          className="flex-1 space-y-3 overflow-y-auto px-4 py-3 sm:px-5"
        >
          {/* Agentic 1-Tap Stack Modifiers tailored to active tab */}
          {(activeTab === 'build' || activeTab === 'rescue') && (
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-2.5">
              <p className="mb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-emerald-300/85">
                {activeTab === 'rescue' ? 'Instant Rescue Action' : '1-Tap Stack Modifiers'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeTab === 'build' ? (
                  <>
                    {onMakeStackNoSignup && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onMakeStackNoSignup();
                          onClose();
                        }}
                        className="nexus-tactile cursor-pointer rounded-xl border border-emerald-400/45 bg-emerald-500/18 px-2.5 py-1.5 text-[11.5px] font-semibold text-emerald-100 hover:bg-emerald-500/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                      >
                        ⚡ Make Stack 100% No Sign-Up
                      </button>
                    )}
                    {onSimplifyPrompt && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onSimplifyPrompt();
                          onClose();
                        }}
                        className="nexus-tactile cursor-pointer rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 text-[11.5px] font-medium text-[#E5ECE9] hover:border-emerald-400/40 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                      >
                        ✨ Simplify Prompt for Beginners
                      </button>
                    )}
                    {onSurpriseCombo && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onSurpriseCombo();
                          onClose();
                        }}
                        className="nexus-tactile cursor-pointer rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 text-[11.5px] font-medium text-[#E5ECE9] hover:border-emerald-400/40 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                      >
                        🎲 Surprise $0 Combo
                      </button>
                    )}
                  </>
                ) : (
                  onAutoLaunchRescueBackup && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        onAutoLaunchRescueBackup();
                        onClose();
                      }}
                      className="nexus-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2 text-[12px] font-semibold text-[#050807] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                    >
                      🛡️ Auto-Launch Fastest Unlimited Backup
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Starter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {HELM_STARTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => ask(chip)}
                className="nexus-tactile cursor-pointer rounded-full border border-emerald-400/25 bg-emerald-500/[0.08] px-2.5 py-1.5 text-[11.5px] font-medium text-emerald-100 hover:border-emerald-400/50 hover:bg-emerald-500/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
              >
                {chip}
              </button>
            ))}
          </div>

          {turns.map((turn) => {
            if (turn.role === 'user') {
              return (
                <div key={turn.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm border border-emerald-400/35 bg-emerald-500/18 px-3.5 py-2 text-[12.5px] leading-snug text-emerald-50">
                    {turn.text}
                  </p>
                </div>
              );
            }

            if (turn.text && !turn.answer) {
              return (
                <div key={turn.id} className="flex items-start gap-2">
                  <p className="rounded-2xl rounded-bl-sm border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#D8E2DE]">
                    {turn.text}
                  </p>
                </div>
              );
            }

            const ans = turn.answer!;
            return (
              <div
                key={turn.id}
                className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-black/35 p-3"
              >
                {/* Helm Verdict */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                    {ans.tags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono text-[9.5px] font-medium uppercase tracking-wider text-emerald-300/85"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[#E5ECE9]">
                    {ans.verdict}
                  </p>
                </div>

                {/* Live Playable 3-Step Stack */}
                {ans.stack && ans.stack.steps.length > 0 && (
                  <div className="rounded-xl border border-emerald-400/25 bg-[#0A110E]/90 p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="truncate font-display text-[13px] font-semibold text-[#F4F7F5]">
                        {ans.stack.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-emerald-300">
                        {ans.stack.steps.length} steps
                      </span>
                    </div>

                    <ol className="space-y-1.5">
                      {ans.stack.steps.map((step) => (
                        <li
                          key={`${ans.id}-step-${step.stepNumber}-${step.model.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-2 py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/12 font-mono text-[9.5px] font-semibold text-emerald-300">
                              0{step.stepNumber}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold text-[#F4F7F5]">
                                {step.model.name}
                              </p>
                              <p className="truncate text-[10.5px] text-[#8FA199]">
                                {step.role}
                              </p>
                            </div>
                          </div>
                          <a
                            href={step.model.affiliateUrl || step.model.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onLaunchTool(step.model)}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-white/[0.09] px-2 py-0.5 text-[10px] font-medium text-[#CBD5D0] hover:border-emerald-400/40 hover:text-emerald-200"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          flashMood('happy', 600);
                          onLoadStack(ans.stack!);
                          onClose();
                        }}
                        className="nexus-tactile inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 text-[12px] font-semibold whitespace-nowrap text-[#050807] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Load into Build Stage</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyStackPrompt(ans.stack!)}
                        className="nexus-tactile inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 text-[11.5px] font-medium whitespace-nowrap text-[#D7E0DC] hover:border-emerald-400/40 hover:text-white"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copiedStackId === ans.stack.id ? 'Copied' : 'Prompt'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Audited Tool Citations */}
                {ans.citations.length > 0 && (
                  <div className="space-y-1.5">
                    {ans.citations.slice(0, 3).map((cite) => (
                      <div
                        key={`${ans.id}-cite-${cite.model.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <AppLink
                              href={`/tool/${getToolSlug(cite.model)}`}
                              onClick={onClose}
                              className="truncate font-display text-[12.5px] font-semibold text-[#F4F7F5] hover:text-emerald-300"
                            >
                              {cite.model.name}
                            </AppLink>
                            <span className="font-mono text-[10px] text-emerald-300/90">
                              {cite.limitNote}
                            </span>
                          </div>
                          <p className="truncate text-[10.5px] text-[#8FA199]">
                            Verified {cite.verifiedDate}
                            {cite.catchNote ? ` · ${cite.catchNote}` : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic();
                              flashMood('happy', 600);
                              onAddToolToBuild(cite.model);
                              onClose();
                            }}
                            className="cursor-pointer rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-emerald-200 hover:bg-emerald-500/22"
                          >
                            + Build
                          </button>
                          <a
                            href={cite.model.affiliateUrl || cite.model.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onLaunchTool(cite.model)}
                            aria-label={`Launch ${cite.model.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-[#CBD5D0] hover:border-emerald-400/40 hover:text-emerald-200"
                          >
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Contextual Shortcut */}
                {ans.suggestedAction === 'rescue' && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenRescue();
                      onClose();
                    }}
                    className="nexus-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/22"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Full Rescue Board</span>
                  </button>
                )}
                {ans.suggestedAction === 'index-no-signup' && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFilteredIndex('no-signup');
                      onClose();
                    }}
                    className="nexus-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/22"
                  >
                    <span>Browse All No Sign-Up Tools in Index →</span>
                  </button>
                )}
                {ans.suggestedAction === 'index-free-api' && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFilteredIndex('free-api');
                      onClose();
                    }}
                    className="nexus-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/22"
                  >
                    <span>Browse All Free API Tools in Index →</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Cockpit Query Bar */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-white/[0.08] p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:p-3.5"
        >
          <div className="nexus-cockpit-input flex h-11 items-center gap-2 rounded-full pl-3.5 pr-1.5">
            <label htmlFor="ask-helm-input" className="sr-only">
              Ask Helm about any free AI tool or workflow
            </label>
            <input
              ref={inputRef}
              id="ask-helm-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a tool's catch, limit, or $0 goal..."
              className="w-full min-w-0 bg-transparent text-[13.5px] text-[#F4F7F5] placeholder:text-[#7E8D87] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send question to Helm"
              className="nexus-tactile inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#10B981] text-[#050807] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
