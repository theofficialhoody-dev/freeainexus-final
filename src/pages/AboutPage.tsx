import { Activity, ArrowRight, HeartHandshake, ShieldCheck } from 'lucide-react';
import { AppLink } from '../utils/navigation';

interface AboutPageProps {
  verifiedCount: number;
  lastChecked: string;
}

export function AboutPage({ verifiedCount, lastChecked }: AboutPageProps) {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981]">
          About FreeAI Nexus
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Zero Paywalls. Zero Fake Trials. Audited Every 6 Hours.
        </h1>
        <p className="text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
          FreeAI Nexus is an independent, continuously verified index of{' '}
          {verifiedCount} truly free AI tools, browser utilities, coding agents,
          and open-source models—built to help everyday people and developers
          skip surprise checkout walls.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#0B0D11]/25 p-5 backdrop-blur-xl">
          <ShieldCheck className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-bold text-white">
            Strict $0 Rule
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
            Every listed tool works today with zero credit card required—never
            auto-renewing trials disguised as free plans.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0B0D11]/25 p-5 backdrop-blur-xl">
          <Activity className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-bold text-white">
            6-Hour Audits
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
            Automated health checks scan reachability, redirects, and pricing
            shifts every 6 hours. Last cycle: {lastChecked}.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0B0D11]/25 p-5 backdrop-blur-xl">
          <HeartHandshake
            className="h-5 w-5 text-[#10B981]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-base font-bold text-white">
            Independent Ranking
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
            Display ads and optional community support never buy badges,
            verification status, or higher placement.
          </p>
        </div>
      </div>

      <section className="space-y-5 rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 text-[15.5px] leading-[1.8] text-[#D1D5DB] backdrop-blur-xl sm:p-9">
        <h2 className="font-display text-2xl font-bold tracking-tight text-white">
          Why We Built This Index
        </h2>
        <p>
          Searching for "free AI tools" has become exhausting. Static listicles
          routinely point visitors to dead waitlists, discontinued betas, or
          seven-day credit-card trials. We built FreeAI Nexus to give beginners,
          students, creators, and indie engineers one calm, honest radar where
          every listing states its real free-tier limits up front.
        </p>

        <h2 className="pt-2 font-display text-2xl font-bold tracking-tight text-white">
          How Our 6-Hour Automated Health Scans Work
        </h2>
        <p>
          Every six hours, automated verification scripts check listed URLs for
          uptime, SSL validity, unexpected redirects, and broken landing pages.
          Whenever a tool pivots behind a hard paywall, introduces a mandatory
          billing gate, or drops offline, it is flagged for manual re-review and
          updated or removed promptly. You can read the complete audit criteria
          in our{' '}
          <AppLink
            href="/guides/how-we-verify-free-ai-tools"
            className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
          >
            6-Hour Verification Methodology Guide
          </AppLink>
          .
        </p>

        <h2 className="pt-2 font-display text-2xl font-bold tracking-tight text-white">
          Transparent Funding Disclosure
        </h2>
        <p>
          Running automated checks, hosting static pre-rendered pages, and
          researching new tools carries modest ongoing infrastructure costs.
          FreeAI Nexus stays free for readers through non-intrusive display
          advertising (Google AdSense) and voluntary community contributions on
          Ko-fi. Occasionally, an outbound tool link may include an optional
          affiliate parameter, always disclosed with{' '}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-[#E5E7EB]">
            rel=&quot;sponsored&quot;
          </code>
          .
        </p>
        <p>
          Crucially, revenue never determines what gets listed, what earns an
          emerald badge, or where any tool ranks. A zero-commission open-source
          utility running locally on your laptop will always outrank a flashy
          paid trial.
        </p>

        <h2 className="pt-2 font-display text-2xl font-bold tracking-tight text-white">
          Built With $0 Tools From This Index
        </h2>
        <p>
          FreeAI Nexus isn&apos;t just a directory—it eats its own cooking. The
          site itself was designed, coded, and deployed on a $0 budget using
          free tools indexed right here, including{' '}
          <AppLink
            href="/tool/google-ai-studio"
            className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
          >
            Google AI Studio
          </AppLink>{' '}
          for prototyping and prompt testing,{' '}
          <AppLink
            href="/tool/freebuff"
            className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
          >
            Freebuff
          </AppLink>{' '}
          for rapid repository edits and refactoring, and{' '}
          <AppLink
            href="/tool/cloudflare-workers-ai"
            className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
          >
            Cloudflare
          </AppLink>{' '}
          for global edge hosting and analytics.
        </p>

        <div className="flex flex-wrap gap-3 pt-4">
          <AppLink
            href="/guides"
            className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 font-display text-sm font-semibold text-[#06080B] transition-colors hover:bg-emerald-400"
          >
            <span>Read Our Guides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </AppLink>
          <AppLink
            href="/contact"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 font-mono text-xs font-medium text-white transition-colors hover:border-[#10B981]/50 hover:text-[#10B981]"
          >
            <span>Contact Us</span>
          </AppLink>
        </div>
      </section>
    </article>
  );
}
