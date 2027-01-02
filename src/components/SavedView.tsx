import { Bookmark, Braces, Check, Play, Plus, Share2, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SavedLoadout } from '../hooks/useSavedStack';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';

export type StarterBlueprint = Omit<SavedLoadout, 'id' | 'savedAt'>;

const STARTER_BLUEPRINTS: StarterBlueprint[] = [
  {
    label: 'PDF → Cited Podcast',
    summary:
      'Turn any dense PDF into a grounded audio brief, polish the mix, and synthesize clean narration.',
    starterPrompt:
      'Summarize the attached PDF into a tight 5-minute podcast script with clear source citations, 3 surprising takeaways, and a memorable closing line.',
    toolIds: ['notebooklm', 'audacity-openvino', 'kokoro-piper-tts'],
  },
  {
    label: 'Zero-Cost Full-Stack App',
    summary:
      'Build a responsive web app, attach serverless AI inference, and wire automated workflows.',
    starterPrompt:
      'Build a clean habit tracker web app with a calm dark UI, daily streaks, quick add/delete controls, and automatic local saving. Keep the code modular and mobile-ready.',
    toolIds: ['freebuff', 'cloudflare-workers-ai', 'n8n'],
  },
  {
    label: 'Faceless Short Video',
    summary:
      'Research viral hooks, generate crisp visual scenes, and record natural voiceover at $0.',
    starterPrompt:
      'Write a punchy 45-second faceless short-form video script about a surprising tech fact. Break it into 5 visual scene prompts with matching voiceover lines.',
    toolIds: ['perplexity-free', 'kling-ai-free', 'kokoro-piper-tts'],
  },
];

interface SavedViewProps {
  loadouts: SavedLoadout[];
  allModels: RadarModel[];
  onLoad: (loadout: SavedLoadout) => void;
  onShare: (toolIds: string[]) => Promise<void>;
  onCopyAgentJson?: (loadout: SavedLoadout) => Promise<void>;
  onDelete: (id: string) => void;
  onGoToBuild: () => void;
  onSaveStarter?: (blueprint: StarterBlueprint) => void;
}

export function SavedView({
  loadouts,
  allModels,
  onLoad,
  onShare,
  onCopyAgentJson,
  onDelete,
  onGoToBuild,
  onSaveStarter,
}: SavedViewProps) {
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [copiedJsonId, setCopiedJsonId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const jsonTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (jsonTimerRef.current) window.clearTimeout(jsonTimerRef.current);
    };
  }, []);

  const handleCopyJson = async (item: SavedLoadout) => {
    if (!onCopyAgentJson) return;
    triggerHaptic();
    await onCopyAgentJson(item);
    setCopiedJsonId(item.id);
    if (jsonTimerRef.current) window.clearTimeout(jsonTimerRef.current);
    jsonTimerRef.current = window.setTimeout(() => {
      setCopiedJsonId((curr) => (curr === item.id ? null : curr));
    }, 2000);
  };

  const handleShare = async (item: SavedLoadout) => {
    triggerHaptic();
    await onShare(item.toolIds);
    setSharedId(item.id);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSharedId((curr) => (curr === item.id ? null : curr));
    }, 2000);
  };

  return (
    <section
      aria-label="Saved loadouts workspace"
      className="mx-auto flex max-w-2xl flex-col gap-6 pt-2"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.028em] text-[#F4F7F5] sm:text-[32px]">
            Saved Loadouts
          </h1>
          <p className="mt-1 text-[13px] tabular-nums text-[#8FA199]">
            {loadouts.length}{' '}
            {loadouts.length === 1 ? 'stack saved' : 'stacks saved'} locally on
            this device
          </p>
        </div>

        <span
          aria-hidden="true"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300"
        >
          <Bookmark className="h-5 w-5 fill-amber-300/70" />
        </span>
      </div>

      {loadouts.length === 0 ? (
        <div className="space-y-4">
          <div className="nexus-machined-slab squircle-card squircle-2xl flex flex-col items-center gap-4 px-6 py-12 text-center">
            <span
              aria-hidden="true"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F0E] text-[#6E7D77]"
            >
              <Bookmark className="h-5 w-5" />
            </span>
            <div className="max-w-sm space-y-1.5">
              <h2 className="font-display text-[17px] font-semibold text-[#F4F7F5]">
                No saved stacks yet
              </h2>
              <p className="pretty-copy text-[13px] leading-relaxed text-[#8FA199]">
                Tap{' '}
                <span className="font-medium text-[#E5E7EB]">Save Loadout</span>{' '}
                on any 3-step stack in Build to keep your favorite $0 workflows
                one tap away.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onGoToBuild();
              }}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#10B981] px-5 text-[13px] font-semibold text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-all hover:bg-emerald-400 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            >
              Go to Build
            </button>
          </div>

          {onSaveStarter && (
            <div className="nexus-machined-slab squircle-card squircle-2xl p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-[14px] font-semibold tracking-[-0.01em] text-[#F4F7F5]">
                  Quick-Add Popular $0 Blueprints
                </h3>
                <span className="font-mono text-[10.5px] text-emerald-300/90">
                  1-tap save
                </span>
              </div>

              <ul className="space-y-2.5">
                {STARTER_BLUEPRINTS.map((blueprint) => {
                  const names = blueprint.toolIds
                    .map(
                      (id) => allModels.find((m) => m.id === id)?.name || id
                    )
                    .filter(Boolean);

                  return (
                    <li
                      key={blueprint.label}
                      className="flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-[14.5px] font-semibold tracking-[-0.015em] text-[#F4F7F5]">
                          {blueprint.label}
                        </p>
                        <p className="mt-0.5 text-[12px] text-emerald-200/85">
                          {names.join(' → ')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onSaveStarter(blueprint);
                        }}
                        aria-label={`Quick-add ${blueprint.label} blueprint`}
                        className="nexus-tactile inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/[0.12] px-3.5 text-[12px] font-semibold whitespace-nowrap text-emerald-200 hover:bg-emerald-500/[0.2] hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                      >
                        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Save Blueprint</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <ul className="space-y-3.5">
          {loadouts.map((item) => {
            const names = item.toolIds
              .map((id) => allModels.find((m) => m.id === id)?.name || id)
              .filter(Boolean);
            const isSharedNow = sharedId === item.id;

            return (
              <li
                key={item.id}
                data-helm-saved-id={item.id}
                data-helm-card-type="saved-stack"
                className="nexus-machined-slab nexus-tactile squircle-card squircle-2xl p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#F4F7F5]">
                    {item.label}
                  </h2>
                  <p className="pretty-copy mt-1 text-[12.5px] leading-snug text-[#8FA199]">
                    {names.join(' → ')}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onLoad(item);
                    }}
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[12.5px] font-semibold text-[#050807] transition-all hover:bg-emerald-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Load</span>
                  </button>

                  {onCopyAgentJson && (
                    <button
                      type="button"
                      onClick={() => handleCopyJson(item)}
                      aria-label={`Copy Agent JSON for ${item.label}`}
                      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                        copiedJsonId === item.id
                          ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-200'
                          : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/35 hover:text-white'
                      }`}
                    >
                      {copiedJsonId === item.id ? (
                        <span>✓ JSON</span>
                      ) : (
                        <>
                          <Braces className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Agent JSON</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleShare(item)}
                    aria-label={`Share ${item.label}`}
                    className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                      isSharedNow
                        ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-200'
                        : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:border-emerald-400/35 hover:text-white'
                    }`}
                  >
                    {isSharedNow ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-emerald-300"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onDelete(item.id);
                    }}
                    aria-label={`Delete saved loadout ${item.label}`}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] transition-colors hover:border-rose-400/40 hover:bg-rose-500/12 hover:text-rose-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
