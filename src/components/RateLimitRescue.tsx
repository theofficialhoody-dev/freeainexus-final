import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  Image,
  MessageSquare,
  Music,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { getFrictionlessBadge } from '../utils/router';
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
  onBackToBuild: () => void;
  onLaunchTool: (model: RadarModel) => void;
}

export function RateLimitRescue({
  allModels,
  initialBlocked = 'claude',
  onBackToBuild,
  onLaunchTool,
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
      aria-label="Hit a rate limit? Instant free backup utility"
      className="mx-auto max-w-2xl pb-8 pt-2 sm:pt-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            onBackToBuild();
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#CBD5D0] transition-colors hover:border-emerald-400/40 hover:text-[#F4F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Build</span>
        </button>

        <span className="optical-pill optical-trim inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
          <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Live $0 Failover</span>
        </span>
      </div>

      <div className="squircle-card squircle-2xl border border-white/[0.1] border-t-white/15 bg-[#0F1412]/82 p-4 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85),0_18px_48px_-24px_rgba(16,185,129,0.24)] backdrop-blur-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 shadow-[0_0_20px_-8px_rgba(16,185,129,0.6)]"
          >
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[21px] font-semibold leading-tight tracking-[-0.025em] text-[#F4F7F5] sm:text-[26px]">
              Hit a Rate Limit? Instant Free Backup
            </h1>
            <p className="pretty-copy mt-1 text-[13px] leading-relaxed text-[#95A39D]">
              Pick what blocked you to pull the top 3 verified $0 replacements
              from our {allModels.length}-tool index—prioritizing No Sign-Up and
              Unlimited tiers.
            </p>
          </div>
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
                onClick={() => {
                  triggerHaptic();
                  setSelectedId(preset.id);
                }}
                className={`optical-pill optical-trim inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border px-3 text-[12.5px] font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:flex-1 ${
                  isSelected
                    ? 'liquid-emerald-glass border-emerald-400/50 text-emerald-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_18px_-6px_rgba(16,185,129,0.55)]'
                    : 'border-white/[0.09] bg-white/[0.03] text-[#CBD5D0] hover:border-white/20 hover:bg-white/[0.06] hover:text-white'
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
                  className="bento-stagger squircle-card squircle-2xl flex flex-col gap-3 border border-white/[0.09] border-t-white/[0.14] bg-[#0B100E]/90 p-3.5 transition-colors hover:border-emerald-400/35 sm:flex-row sm:items-center sm:justify-between sm:p-4"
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
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-emerald-300/90">
                          #{idx + 1}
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

                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      triggerHaptic();
                      onLaunchTool(model);
                    }}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-[12.5px] font-semibold whitespace-nowrap text-[#050807] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-8px_rgba(16,185,129,0.55)] transition-all duration-200 hover:bg-emerald-400 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                  >
                    <span>Launch Backup</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
