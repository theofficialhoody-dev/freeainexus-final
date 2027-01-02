import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  Image,
  MessageSquare,
  Music,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { getFrictionlessBadge } from '../utils/router';
import { GhostMascot } from './BrandLogo';
import { getToolSlug } from '../utils/seo';
import {
  ToolCapability,
  getToolCapabilities,
} from '../utils/toolCapabilities';

export type BlockedToolId =
  | 'claude'
  | 'chatgpt'
  | 'midjourney'
  | 'cursor'
  | 'perplexity'
  | 'suno';

interface RescuePreset {
  id: BlockedToolId;
  label: string;
  capabilityLabel: string;
  requiredCaps: ToolCapability[];
  excludeIds: string[];
  preferredIds: string[];
  strictCategory?: RadarModel['category'];
}

const RESCUE_PRESETS: RescuePreset[] = [
  {
    id: 'claude',
    label: 'Claude',
    capabilityLabel: 'Reasoning & Writing',
    requiredCaps: ['text', 'code', 'research'],
    excludeIds: ['claude-free'],
    preferredIds: ['deepseek-chat', 'duck-ai', 'google-ai-studio', 'kontiki'],
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    capabilityLabel: 'Everyday Chat & Writing',
    requiredCaps: ['text', 'research'],
    excludeIds: ['chatgpt-free'],
    preferredIds: ['duck-ai', 'deepseek-chat', 'google-ai-studio', 'kontiki'],
  },
  {
    id: 'midjourney',
    label: 'Midjourney',
    capabilityLabel: 'AI Image Generation',
    requiredCaps: ['image'],
    excludeIds: ['kling-ai-free', 'hailuo-ai-free', 'upscayl'],
    preferredIds: [
      'google-whisk-imagefx',
      'ideogram-free',
      'microsoft-designer',
      'automatic1111-forge',
    ],
  },
  {
    id: 'cursor',
    label: 'Cursor',
    capabilityLabel: 'AI Coding & Agents',
    requiredCaps: ['code'],
    excludeIds: ['google-colab'],
    preferredIds: [
      'freebuff',
      'cline-openrouter-free',
      'github-copilot-free',
      'opencode',
    ],
    strictCategory: 'Coding & Agents',
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    capabilityLabel: 'Cited Search & Research',
    requiredCaps: ['research'],
    excludeIds: ['perplexity-free', 'perplexity-comet'],
    preferredIds: ['duck-ai', 'notebooklm', 'deepseek-chat', 'elicit'],
  },
  {
    id: 'suno',
    label: 'Suno',
    capabilityLabel: 'Music & Audio Creation',
    requiredCaps: ['audio'],
    excludeIds: ['suno-free', 'faster-whisper'],
    preferredIds: [
      'riffusion',
      'audacity-openvino',
      'udio-free',
      'kokoro-piper-tts',
    ],
    strictCategory: 'Music & Audio',
  },
];

function getToolDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function BackupFavicon({ model }: { model: RadarModel }) {
  const [failed, setFailed] = useState(false);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;

  if (faviconUrl && !failed) {
    return (
      <img
        src={faviconUrl}
        alt=""
        width={20}
        height={20}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-5 w-5 rounded-[5px] object-contain"
      />
    );
  }

  switch (model.category) {
    case 'Coding & Agents':
      return <Code2 className="h-4 w-4 text-sky-300" aria-hidden="true" />;
    case 'Image & Video':
      return <Image className="h-4 w-4 text-emerald-200" aria-hidden="true" />;
    case 'Music & Audio':
      return <Music className="h-4 w-4 text-teal-200" aria-hidden="true" />;
    case 'Chat & Research':
      return <MessageSquare className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
    default:
      return <Sparkles className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
  }
}

export function getRescueBackups(
  blockedId: BlockedToolId,
  allModels: RadarModel[]
): RadarModel[] {
  const preset =
    RESCUE_PRESETS.find((p) => p.id === blockedId) || RESCUE_PRESETS[0];

  const excludeSet = new Set(preset.excludeIds);
  const candidates = allModels.filter((model) => {
    if (excludeSet.has(model.id)) return false;
    if (preset.strictCategory && model.category !== preset.strictCategory) {
      return false;
    }
    const caps = getToolCapabilities(model);
    return preset.requiredCaps.some((cap) => caps.includes(cap));
  });

  candidates.sort((a, b) => {
    const aPref = preset.preferredIds.indexOf(a.id);
    const bPref = preset.preferredIds.indexOf(b.id);
    if (aPref !== -1 || bPref !== -1) {
      return (aPref === -1 ? 999 : aPref) - (bPref === -1 ? 999 : bPref);
    }
    // Prioritize No Sign-Up first, then $0 Unlimited (status green)
    const aScore = (a.noSignup ? 2 : 0) + (a.status === 'green' ? 1 : 0);
    const bScore = (b.noSignup ? 2 : 0) + (b.status === 'green' ? 1 : 0);
    return bScore - aScore;
  });

  return candidates.slice(0, 3);
}

interface RateLimitRescueProps {
  allModels: RadarModel[];
  initialBlocked?: BlockedToolId;
  helmMood?: 'idle' | 'scanning' | 'happy';
  onBackToBuild: () => void;
  onLaunchTool: (model: RadarModel) => void;
  onAddToBuild?: (model: RadarModel) => void;
}

export function RateLimitRescue({
  allModels,
  initialBlocked = 'claude',
  helmMood = 'idle',
  onBackToBuild,
  onLaunchTool,
  onAddToBuild,
}: RateLimitRescueProps) {
  const [selectedId, setSelectedId] = useState<BlockedToolId>(initialBlocked);

  const activePreset = useMemo(
    () => RESCUE_PRESETS.find((p) => p.id === selectedId) || RESCUE_PRESETS[0],
    [selectedId]
  );

  const backups = useMemo(
    () => getRescueBackups(selectedId, allModels),
    [selectedId, allModels]
  );

  return (
    <section
      aria-label="Blocked by a paywall or limit? Instant free backup utility"
      className="mx-auto flex max-w-2xl flex-col gap-6 pt-2"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[25px] font-semibold leading-tight tracking-[-0.028em] text-[#F4F7F5] sm:text-[32px]">
            Blocked by a Paywall or Limit?
          </h1>
          <p className="pretty-copy mt-1 text-[13px] leading-relaxed text-[#8FA199]">
            Pick what stopped you for the top 3 verified $0 unlimited backups.
          </p>
        </div>

        <span className="nexus-liquid-nav inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/45 shadow-[0_8px_24px_rgba(16,185,129,0.28)]">
          <GhostMascot
            size={26}
            idle={helmMood === 'idle'}
            hopping={helmMood === 'scanning'}
            celebrating={helmMood === 'happy'}
          />
        </span>
      </div>

      <div className="nexus-machined-slab squircle-card squircle-2xl p-4 sm:p-6">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium uppercase tracking-wider text-[#8FA199]">
            What hit a limit?
          </span>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onBackToBuild();
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[#9BA8A2] transition-colors hover:text-[#F4F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            <span>Build</span>
          </button>
        </div>

        {/* 6 Blocked-Tool Selector Chips (3×2 mobile, single row desktop) */}
        <div
          role="group"
          aria-label="Choose the tool that rate-limited you"
          className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
        >
          {RESCUE_PRESETS.map((preset) => {
            const isSelected = preset.id === selectedId;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                data-helm-limit-target={preset.label}
                data-helm-card-type="limit-pill"
                onClick={() => {
                  triggerHaptic();
                  setSelectedId(preset.id);
                }}
                className={`nexus-tactile optical-pill optical-trim inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border px-3 text-[12.5px] font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:flex-1 ${
                  isSelected
                    ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_18px_-6px_rgba(16,185,129,0.55)]'
                    : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Matched Top-3 Verified $0 Backups */}
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-[#9BA8A2]">
              Top 3 $0 backups for{' '}
              <span className="font-semibold text-[#F4F7F5]">
                {activePreset.label}
              </span>
            </p>
            <span className="font-mono text-[10.5px] text-emerald-300/90">
              {activePreset.capabilityLabel}
            </span>
          </div>

          <ul className="space-y-2.5">
            {backups.map((model, idx) => {
              const badge = getFrictionlessBadge(model);
              const href = model.affiliateUrl || model.url;
              const slug = getToolSlug(model);
              return (
                <li
                  key={`${selectedId}-${model.id}`}
                  data-helm-tool-id={model.id}
                  data-helm-card-type="rescue-backup"
                  className="bento-stagger nexus-machined-slab nexus-tactile squircle-card squircle-2xl flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#070A09]"
                    >
                      <BackupFavicon model={model} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide tabular-nums text-emerald-300/90">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <AppLink
                          href={`/tool/${slug}`}
                          className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#F4F7F5] hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                        >
                          {model.name}
                        </AppLink>
                        <span
                          className={`optical-pill optical-trim inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                            badge.tone === 'emerald'
                              ? 'bg-emerald-500/[0.14] text-emerald-300'
                              : 'bg-white/[0.07] text-[#CBD5D0]'
                          }`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <p className="mt-1 font-mono text-[10.5px] font-medium text-emerald-200/90">
                        {model.freeReality}
                      </p>
                      <p className="pretty-copy mt-0.5 text-[12px] leading-snug text-[#95A39D]">
                        {model.purpose}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        triggerHaptic();
                        onLaunchTool(model);
                      }}
                      className="nexus-tactile inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[12.5px] font-semibold whitespace-nowrap text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-8px_rgba(16,185,129,0.55)] hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 sm:flex-none"
                    >
                      <span>Launch Backup</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>

                    {onAddToBuild && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic();
                          onAddToBuild(model);
                        }}
                        aria-label={`Add ${model.name} to active Build loadout`}
                        className="nexus-tactile inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 text-[12px] font-semibold whitespace-nowrap text-[#D7E0DC] hover:border-emerald-400/45 hover:bg-emerald-500/[0.12] hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                      >
                        + Build
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
