import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Image,
  Lock,
  MessageSquare,
  Music,
  Plus,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ToolCard } from '../components/ToolCard';
import { RadarModel } from '../types/radar';
import { triggerHaptic } from '../utils/motion';
import { AppLink } from '../utils/navigation';
import { buildPromptLaunchUrl } from '../utils/promptLinks';
import {
  getFreeTierBadge,
  getOutcomeCategoryLabel,
  getSetupBadge,
  isWebReady,
} from '../utils/router';
import { getToolSlug, getVerifiedLabel } from '../utils/seo';

function getToolDomain(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function ToolDetailFavicon({ model }: { model: RadarModel }) {
  const [failed, setFailed] = useState(false);
  const domain = getToolDomain(model.url);
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
    : null;

  useEffect(() => {
    setFailed(false);
  }, [model.id]);

  if (faviconUrl && !failed) {
    return (
      <img
        src={faviconUrl}
        alt=""
        width={32}
        height={32}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-8 w-8 rounded-md object-contain"
      />
    );
  }

  switch (model.category) {
    case 'Coding & Agents':
      return <Code2 className="h-6 w-6 text-sky-300" aria-hidden="true" />;
    case 'Image & Video':
      return <Image className="h-6 w-6 text-emerald-200" aria-hidden="true" />;
    case 'Music & Audio':
      return <Music className="h-6 w-6 text-teal-200" aria-hidden="true" />;
    case 'Chat & Research':
      return (
        <MessageSquare className="h-6 w-6 text-emerald-300" aria-hidden="true" />
      );
    default:
      return <Sparkles className="h-6 w-6 text-emerald-300" aria-hidden="true" />;
  }
}

interface ToolDetailProps {
  model: RadarModel;
  allModels: RadarModel[];
  isSaved?: boolean;
  onToggleSave?: (model: RadarModel) => void;
  onAddToLoadout?: (model: RadarModel) => void;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
  onLaunch: (model: RadarModel) => void;
}

export function ToolDetail({
  model,
  allModels,
  isSaved = false,
  onToggleSave,
  onAddToLoadout,
  onCopyText,
  onLaunch,
}: ToolDetailProps) {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSetup, setCopiedSetup] = useState(false);
  const [addedToLoadout, setAddedToLoadout] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopiedPrompt(false);
    setCopiedSetup(false);
    setAddedToLoadout(false);
  }, [model.id]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const categoryLabel = getOutcomeCategoryLabel(model);
  const freeBadge = getFreeTierBadge(model);
  const setupLabel = getSetupBadge(model);
  const webReady = isWebReady(model);
  const verifiedLabel = getVerifiedLabel(model);
  const launchUrl = model.affiliateUrl || model.url;
  const promptLaunch = buildPromptLaunchUrl(model, model.starterPrompt);
  const reportHref = `/contact?type=report&tool=${encodeURIComponent(
    model.name
  )}&url=${encodeURIComponent(model.url)}`;
  const slug = getToolSlug(model);

  const overviewParagraphs = useMemo(() => {
    if (model.overview && model.overview.trim()) {
      return model.overview
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    }
    return [
      `${model.name} is a verified free AI option in the ${categoryLabel} category designed around a clear goal: ${model.purpose}`,
      `Free access currently lists: ${model.freeReality}. ${
        webReady
          ? 'You can open it directly inside a modern web browser without installing software or touching command-line tools.'
          : 'This tool supports local or developer-grade workflows; follow the setup snippet below to get started on your own machine or free API key.'
      }`,
      'FreeAI Nexus checks active listings on a repeating six-hour cycle to confirm reachability and watch for surprise pricing changes. Always review the official provider terms before pasting confidential or regulated records.',
    ];
  }, [model, categoryLabel, webReady]);

  const freeTierText = useMemo(() => {
    if (model.freeTierDetails && model.freeTierDetails.trim()) {
      return model.freeTierDetails;
    }
    return `Verified $0 listing (${model.freeReality}). No credit card is required to get started under standard provider free-tier terms. Because AI vendors occasionally revise quotas, watermark rules, or commercial terms, confirm the latest usage policy on ${model.name}'s official website before commercial redistribution.`;
  }, [model]);

  const bestForItems = useMemo(() => {
    if (model.bestFor && model.bestFor.length > 0) {
      return model.bestFor;
    }
    return [
      {
        title: `Everyday ${categoryLabel} Tasks`,
        tip: `Start with the copyable starter prompt below, then add one concrete example or constraint so ${model.name} matches your real goal immediately.`,
      },
      {
        title: 'Zero-Cost Prototyping & Exploration',
        tip: 'Bookmark this tool alongside one backup pick from the same category so you never stall if a daily free rate cap temporarily resets.',
      },
      {
        title: 'Comparing Output Against Alternatives',
        tip: 'Run the exact same short prompt across two verified free tools to judge tone, speed, and factual accuracy before committing to a workflow.',
      },
    ];
  }, [model, categoryLabel]);

  const limitationItems = useMemo(() => {
    if (model.limitations && model.limitations.length > 0) {
      return model.limitations;
    }
    const items: string[] = [];
    if (!model.noSignup) {
      items.push(
        'Requires creating a free account (no credit card) before starting a session.'
      );
    }
    if (model.status === 'yellow') {
      items.push(
        `Enforces renewable free-tier usage caps (${model.freeReality}) rather than unlimited high-volume runs.`
      );
    }
    if (!webReady) {
      items.push(
        'Requires light local setup, software installation, or a free developer API key.'
      );
    }
    items.push(
      'Free-tier features, response speeds, and provider terms can change over time—verify critical outputs independently.'
    );
    return items.slice(0, 3);
  }, [model, webReady]);

  const relatedModels = useMemo(() => {
    const sameCategory = allModels.filter(
      (m) => m.category === model.category && m.id !== model.id
    );
    if (sameCategory.length >= 3) {
      return sameCategory.slice(0, 3);
    }
    const extras = allModels.filter(
      (m) => m.category !== model.category && m.id !== model.id
    );
    return [...sameCategory, ...extras].slice(0, 3);
  }, [allModels, model]);

  const handleCopyPrompt = async () => {
    await onCopyText(
      model.starterPrompt,
      `Starter prompt copied for ${model.name}.`
    );
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleCopySetup = async () => {
    await onCopyText(model.setupSnippet, 'Setup snippet copied.');
    setCopiedSetup(true);
    window.setTimeout(() => setCopiedSetup(false), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#9CA3AF]"
      >
        <AppLink
          href="/"
          className="transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
        >
          Home
        </AppLink>
        <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
        <AppLink
          href="/"
          className="transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
        >
          {categoryLabel}
        </AppLink>
        <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
        <span className="text-white" aria-current="page">
          {model.name}
        </span>
      </nav>

      {/* Hero Header Card */}
      <section className="rounded-3xl border border-white/10 border-t-white/[0.16] bg-[#0B0D11]/30 p-6 backdrop-blur-xl sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-4">
            {/* Status & Attribute Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/[0.1] px-3 py-1 font-mono text-[11px] font-medium text-[#34D399]">
                <span
                  aria-hidden="true"
                  className="relative flex h-2 w-2 shrink-0 items-center justify-center"
                >
                  <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981]" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
                </span>
                <span>Nexus Audit: Active · $0 Verified</span>
              </span>
              <span className="inline-flex items-center rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-[#CBD5E1]">
                {categoryLabel}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
                  freeBadge.tone === 'emerald'
                    ? 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                }`}
              >
                {freeBadge.label}
              </span>
              {model.noSignup && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#10B981]">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  No Sign-Up
                </span>
              )}
              {model.runsLocally && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Runs Locally
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5 sm:gap-4">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_24px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md sm:h-14 sm:w-14"
              >
                <ToolDetailFavicon model={model} />
              </span>
              <h1 className="min-w-0 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {model.name}
              </h1>
            </div>

            <p className="max-w-2xl text-base leading-relaxed text-[#D1D5DB] sm:text-lg">
              {model.purpose}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 font-mono text-xs text-[#9CA3AF]">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  webReady
                    ? 'border-[#10B981]/25 bg-[#10B981]/[0.08] text-[#10B981]'
                    : 'border-white/10 bg-white/[0.04] text-[#CBD5E1]'
                }`}
              >
                {setupLabel}
              </span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span>{verifiedLabel}</span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <AppLink
                href={reportHref}
                className="text-[#9CA3AF] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#10B981] hover:decoration-[#10B981]/60"
              >
                Report a paywall change
              </AppLink>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col lg:items-stretch">
            <a
              href={launchUrl}
              target="_blank"
              rel={
                model.affiliateUrl
                  ? 'noopener noreferrer sponsored'
                  : 'noopener noreferrer'
              }
              onClick={() => onLaunch(model)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 font-display text-sm font-semibold text-[#06080B] shadow-[0_0_32px_-6px_rgba(16,185,129,0.55)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
            >
              <span>Launch Free Tool</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>

            {(onAddToLoadout || onToggleSave) && (
              <button
                type="button"
                aria-pressed={onAddToLoadout ? addedToLoadout : isSaved}
                onClick={() => {
                  triggerHaptic();
                  if (onAddToLoadout) {
                    onAddToLoadout(model);
                    setAddedToLoadout(true);
                    if (addedTimerRef.current) {
                      window.clearTimeout(addedTimerRef.current);
                    }
                    addedTimerRef.current = window.setTimeout(() => {
                      setAddedToLoadout(false);
                    }, 2200);
                  } else if (onToggleSave) {
                    onToggleSave(model);
                  }
                }}
                className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 py-2.5 font-mono text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap ${
                  addedToLoadout || (!onAddToLoadout && isSaved)
                    ? 'border-[#10B981]/45 bg-[#10B981]/[0.14] text-[#34D399]'
                    : 'border-white/12 bg-white/[0.04] text-[#E5E7EB] hover:border-[#10B981]/45 hover:text-white'
                }`}
              >
                {addedToLoadout ? (
                  <span>✓ Added to Loadout</span>
                ) : onAddToLoadout ? (
                  <>
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Add to Active Loadout</span>
                  </>
                ) : (
                  <>
                    <Bookmark
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSaved ? 'fill-current text-[#34D399]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {isSaved ? '✓ Added to Loadout' : 'Add to Active Loadout'}
                    </span>
                  </>
                )}
              </button>
            )}

            <AppLink
              href="/"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2 font-mono text-xs font-medium text-[#9CA3AF] transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Free Tools</span>
            </AppLink>
          </div>
        </div>
      </section>

      {/* Main Content Grid: Overview + Free Tier Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="space-y-4 rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 backdrop-blur-xl sm:p-8 lg:col-span-8">
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Overview
          </h2>
          <div className="space-y-4 text-[15px] leading-[1.75] text-[#D1D5DB]">
            {overviewParagraphs.map((paragraph, index) => (
              <p key={`${slug}-overview-${index}`}>{paragraph}</p>
            ))}
          </div>
        </article>

        <aside className="flex flex-col gap-4 rounded-3xl border border-[#10B981]/35 bg-[#10B981]/[0.07] p-6 backdrop-blur-xl sm:p-7 lg:col-span-4">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-[#10B981] uppercase">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Free Tier Breakdown</span>
          </div>
          <p className="text-sm leading-relaxed text-[#E5E7EB]">
            {freeTierText}
          </p>
          <div className="mt-auto border-t border-[#10B981]/20 pt-3 font-mono text-[11px] text-[#10B981]/90">
            Status: {model.statusText} · {verifiedLabel}
          </div>
        </aside>
      </div>

      {/* Interactive Copyable Starter Prompt (+ Quick Setup) */}
      <section className="rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 backdrop-blur-xl sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              Starter Prompt
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {promptLaunch.prefilled && (
              <a
                href={promptLaunch.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onLaunch(model)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/15 px-4 py-2 font-mono text-xs font-medium text-[#34D399] transition-colors hover:bg-[#10B981]/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
              >
                <span>Launch With Prompt</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-xs font-medium text-white transition-colors hover:border-[#10B981]/50 hover:bg-[#10B981]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] whitespace-nowrap"
            >
              {copiedPrompt ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span className="text-[#10B981]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                  <span>Copy Prompt</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-4 whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-[#0B0D11]/45 p-5 font-sans text-base leading-relaxed text-white/95">
          {model.starterPrompt}
        </p>

        {model.setupSnippet && (
          <div className="mt-5 border-t border-white/[0.08] pt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#9CA3AF]">
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quick-Start Setup</span>
              </span>
              <button
                type="button"
                onClick={handleCopySetup}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#9CA3AF] transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
              >
                {copiedSetup ? (
                  <>
                    <Check className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                    <span className="text-[#10B981]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy Setup</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#06080B]/70 p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]">
              <code>{model.setupSnippet}</code>
            </pre>
          </div>
        )}
      </section>

      {/* Best Use Cases & Tips + Honest Limitations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 backdrop-blur-xl sm:p-8">
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            Best Use Cases &amp; Tips
          </h2>
          <ul className="mt-5 space-y-4">
            {bestForItems.map((item, idx) => (
              <li
                key={`${slug}-bestfor-${idx}`}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4"
              >
                <div className="font-display text-sm font-bold text-[#10B981]">
                  {item.title}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                  {item.tip}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 backdrop-blur-xl sm:p-8">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 text-amber-300"
              aria-hidden="true"
            />
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              Honest Limitations
            </h2>
          </div>
          <ul className="mt-5 space-y-3.5">
            {limitationItems.map((limitation, idx) => (
              <li
                key={`${slug}-limit-${idx}`}
                className="flex items-start gap-3 text-sm leading-relaxed text-[#CBD5E1]"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300/80"
                />
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-xs leading-relaxed text-[#9CA3AF]">
            Spotted a paywall change or broken link on {model.name}?{' '}
            <AppLink
              href={reportHref}
              className="font-medium text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
            >
              Report it here
            </AppLink>{' '}
            so we can re-verify immediately.
          </div>
        </section>
      </div>

      {/* More Free [Category] Tools */}
      {relatedModels.length > 0 && (
        <section className="space-y-5 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              More Free {categoryLabel} Tools
            </h2>
            <AppLink
              href="/"
              className="font-mono text-xs font-medium text-[#10B981] transition-colors hover:text-emerald-300"
            >
              Browse Full Index →
            </AppLink>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {relatedModels.map((related) => (
              <ToolCard
                key={related.id}
                model={related}
                onLaunch={onLaunch}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
