import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { EDITORIAL_GUIDES } from '../data/guides';
import { AppLink } from '../utils/navigation';

export function GuidesHub() {
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="mx-auto max-w-3xl text-center">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981] backdrop-blur-md">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Evergreen Guides</span>
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Free AI Guides &amp; Field Notes
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
          Plain-English tutorials explaining how to use verified $0 AI tools for
          everyday tasks, writing, image generation, coding, and local privacy—no
          credit card trials, no filler.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {EDITORIAL_GUIDES.map((guide, index) => (
          <AppLink
            key={guide.slug}
            href={`/guides/${guide.slug}`}
            className={`group flex h-full flex-col justify-between gap-5 rounded-3xl border border-white/10 border-t-white/[0.16] bg-[#0B0D11]/25 p-6 backdrop-blur-xl transition-all duration-200 hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] sm:p-7 ${
              index === 0 ? 'md:col-span-2' : ''
            }`}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#9CA3AF]">
                <span className="font-medium text-[#10B981]">
                  {guide.category}
                </span>
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {guide.readTime}
                </span>
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
                <span>Updated {guide.updatedDate}</span>
              </div>

              <h2
                className={`font-display font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-[#10B981] ${
                  index === 0 ? 'text-2xl sm:text-3xl' : 'text-xl'
                }`}
              >
                {guide.title}
              </h2>

              <p className="text-sm leading-relaxed text-[#CBD5E1] sm:text-[15px]">
                {guide.excerpt}
              </p>
            </div>

            <div className="mt-auto inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#10B981]">
              <span>Read full guide</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </AppLink>
        ))}
      </div>
    </div>
  );
}
