import { AppLink } from '../utils/navigation';

export function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <p className="inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981]">
          Legal
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Terms of Service
        </h1>
        <p className="font-mono text-xs text-[#9CA3AF]">
          Last updated: December 31, 2026 · FreeAI Nexus (freeainexus.com)
        </p>
      </header>

      <div className="space-y-8 rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 text-[15px] leading-[1.8] text-[#D1D5DB] backdrop-blur-xl sm:p-9">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using freeainexus.com (&quot;FreeAI Nexus&quot;),
            you agree to these Terms of Service. If you do not agree with any
            part of these terms, please discontinue use of the site.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            2. Third-Party AI Tools &amp; Pricing Changes
          </h2>
          <p>
            FreeAI Nexus serves as an independent directory and editorial guide
            linking to third-party websites, APIs, and open-source software. We
            do not own, operate, or control the listed external services.
            Although we run automated 6-hour health scans and periodic manual
            audits, third-party providers may modify their free tiers, impose
            daily caps, add watermarks, update terms, or introduce paid pricing
            at any time without notifying us. Always verify current pricing and
            licensing terms directly on the provider&apos;s official site before
            commercial use.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            3. Intellectual Property Rights
          </h2>
          <p>
            Original editorial content published on FreeAI Nexus—including our
            evergreen guides, verification methodology, tool overviews, page
            design, and branding—is owned by FreeAI Nexus and protected by
            applicable copyright laws. You are welcome to copy and customize our
            starter prompts for your own personal or commercial projects.
            However, scraping, republishing, or repackaging our full guides or
            directory database for competing commercial redistribution without
            prior written permission is prohibited.
          </p>
          <p>
            All third-party product names, logos, and trademarks remain the
            property of their respective owners and are referenced solely for
            identification and review purposes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            4. Acceptable Use
          </h2>
          <p>
            You agree not to misuse FreeAI Nexus by attempting to disrupt our
            infrastructure, bypass security controls, submit malicious links or
            fraudulent tool listings, or automate abusive traffic against the
            service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            5. Disclaimers &amp; Limitation of Liability
          </h2>
          <p>
            All content, listings, guides, and prompts on FreeAI Nexus are
            provided &quot;as is&quot; and &quot;as available&quot; without
            warranties of any kind, express or implied, including fitness for a
            particular purpose, continuous availability, or error-free accuracy.
            AI-generated outputs from third-party tools can contain mistakes and
            should be independently reviewed before relying on them for legal,
            financial, medical, or production decisions.
          </p>
          <p>
            To the fullest extent permitted by law, FreeAI Nexus shall not be
            liable for any indirect, incidental, or consequential damages
            arising from your use of the site or any third-party tool linked
            from our directory.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            6. Changes &amp; Contact
          </h2>
          <p>
            We may revise these Terms of Service as the site evolves. Continued
            use after updates are posted constitutes acceptance of the revised
            terms. Questions? Reach us at{' '}
            <a
              href="mailto:contact@freeainexus.com"
              className="font-medium text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
            >
              contact@freeainexus.com
            </a>{' '}
            or via our{' '}
            <AppLink
              href="/contact"
              className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
            >
              Contact page
            </AppLink>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
