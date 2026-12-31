import { ArrowLeft, ArrowRight, ChevronRight, Clock } from 'lucide-react';
import { EDITORIAL_GUIDES, EditorialGuide } from '../data/guides';
import { AppLink } from '../utils/navigation';

interface GuideDetailProps {
  guide: EditorialGuide;
}

export function GuideDetail({ guide }: GuideDetailProps) {
  const otherGuides = EDITORIAL_GUIDES.filter((g) => g.slug !== guide.slug).slice(
    0,
    2
  );

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#9CA3AF]"
      >
        <AppLink
          href="/"
          className="transition-colors hover:text-[#10B981] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          Home
        </AppLink>
        <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
        <AppLink
          href="/guides"
          className="transition-colors hover:text-[#10B981] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          Guides
        </AppLink>
        <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
        <span className="text-white" aria-current="page">
          {guide.category}
        </span>
      </nav>

      {/* Article Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#9CA3AF]">
          <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-medium text-[#10B981]">
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {guide.readTime}
          </span>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <span>Updated {guide.updatedDate}</span>
        </div>

        <h1 className="font-display text-3xl font-bold leading-[1.18] tracking-tight text-white sm:text-4xl">
          {guide.title}
        </h1>

        <p className="text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
          {guide.excerpt}
        </p>
      </header>

      {/* Table of Contents */}
      <nav
        aria-label="Table of contents"
        className="rounded-2xl border border-white/10 bg-[#0B0D11]/30 p-5 backdrop-blur-xl"
      >
        <div className="mb-3 font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
          In This Guide
        </div>
        <ol className="space-y-2 text-sm text-[#CBD5E1]">
          {guide.sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="transition-colors hover:text-[#10B981] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
              >
                {section.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Body Prose */}
      <div className="space-y-10 rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 backdrop-blur-xl sm:p-9">
        <div className="space-y-4 text-[16px] leading-[1.8] text-[#D1D5DB]">
          {guide.intro.map((paragraph, i) => (
            <p key={`intro-${i}`}>{paragraph}</p>
          ))}
        </div>

        {guide.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-8 space-y-4 border-t border-white/[0.07] pt-8"
          >
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              {section.heading}
            </h2>

            <div className="space-y-4 text-[15.5px] leading-[1.8] text-[#D1D5DB]">
              {section.paragraphs.map((paragraph, i) => (
                <p key={`${section.id}-p-${i}`}>{paragraph}</p>
              ))}
            </div>

            {section.bullets && section.bullets.length > 0 && (
              <ul className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-sm leading-relaxed text-[#E5E7EB]">
                {section.bullets.map((bullet, idx) => (
                  <li key={`${section.id}-b-${idx}`} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}

            {section.callout && (
              <div className="rounded-2xl border border-[#10B981]/30 bg-[#10B981]/[0.08] p-5">
                <div className="font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
                  {section.callout.title}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#E5E7EB]">
                  {section.callout.body}
                </p>
              </div>
            )}

            {section.toolLinks && section.toolLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {section.toolLinks.map((link) => (
                  <AppLink
                    key={link.href + link.label}
                    href={link.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-1.5 font-mono text-xs font-medium text-[#10B981] transition-colors hover:border-[#10B981] hover:bg-[#10B981] hover:text-[#06080B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </AppLink>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Continue Reading */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            More Evergreen Guides
          </h2>
          <AppLink
            href="/guides"
            className="inline-flex items-center gap-1 font-mono text-xs text-[#10B981] hover:text-emerald-300"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            <span>All Guides</span>
          </AppLink>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {otherGuides.map((item) => (
            <AppLink
              key={item.slug}
              href={`/guides/${item.slug}`}
              className="group rounded-2xl border border-white/10 bg-[#0B0D11]/25 p-5 backdrop-blur-xl transition-all hover:border-[#10B981]/45 hover:bg-[#0B0D11]/40"
            >
              <div className="font-mono text-[10.5px] text-[#10B981]">
                {item.category} · {item.readTime}
              </div>
              <h3 className="mt-2 font-display text-base font-bold leading-snug text-white transition-colors group-hover:text-[#10B981]">
                {item.title}
              </h3>
            </AppLink>
          ))}
        </div>
      </div>
    </article>
  );
}
