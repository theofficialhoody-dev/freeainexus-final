import { AppLink } from '../utils/navigation';

export function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <p className="inline-flex items-center rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981]">
          Legal &amp; Privacy
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="font-mono text-xs text-[#9CA3AF]">
          Last updated: December 31, 2026 · FreeAI Nexus (freeainexus.com)
        </p>
      </header>

      <div className="space-y-8 rounded-3xl border border-white/10 bg-[#0B0D11]/25 p-6 text-[15px] leading-[1.8] text-[#D1D5DB] backdrop-blur-xl sm:p-9">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            1. Overview
          </h2>
          <p>
            FreeAI Nexus (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;)
            operates freeainexus.com as a public directory and educational
            resource for free AI tools. We do not require visitors to register
            an account, enter a credit card, or submit personal prompts to our
            servers in order to browse listings or guides.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            2. Analytics We Use
          </h2>
          <p>
            To understand which guides and tool pages help readers most and keep
            site performance fast, we use two measurement tools:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-[#CBD5E1]">
            <li>
              <strong className="text-white">Google Analytics 4 (GA4):</strong>{' '}
              Loaded via Google Tag Manager to measure aggregated page views,
              device categories, referral sources, and general engagement trends.
              Google may use cookies or similar identifiers in accordance with
              Google&apos;s Privacy Policy.
            </li>
            <li>
              <strong className="text-white">Cloudflare Web Analytics:</strong>{' '}
              Privacy-first, cookie-free edge analytics that tracks basic
              performance metrics and aggregate visit counts without building
              cross-site user profiles.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            3. Cookies &amp; Local Browser Storage
          </h2>
          <p>
            Cookies are small text files stored by your browser. FreeAI Nexus
            uses minimal browser{' '}
            <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-[#E5E7EB]">
              localStorage
            </code>{' '}
            strictly to remember interface preferences (such as identifying
            newly added tools since your last visit). Third-party advertising
            and analytics partners described below may set their own cookies
            subject to your browser settings and regional consent choices.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            4. Google AdSense &amp; DoubleClick DART Cookie
          </h2>
          <p>
            We use Google AdSense to display non-intrusive advertisements that
            help fund our automated 6-hour verification pipeline and hosting
            costs. Third-party vendors, including Google, use cookies—including
            the DoubleClick DART cookie—to serve ads based on a visitor&apos;s
            prior visits to freeainexus.com or other websites on the internet.
          </p>
          <p>
            Google&apos;s use of advertising cookies enables it and its partners
            to serve ads to visitors based on their visits to our site and other
            sites on the web. You may opt out of personalized advertising at any
            time using the official links below:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-[#CBD5E1]">
            <li>
              Google Ads Settings:{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
              >
                https://adssettings.google.com
              </a>
            </li>
            <li>
              Digital Advertising Alliance Opt-Out:{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
              >
                https://www.aboutads.info/choices/
              </a>
            </li>
          </ul>
          <p>
            You can also block or clear cookies directly through your web
            browser&apos;s privacy settings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            5. Third-Party Links
          </h2>
          <p>
            Our directory links outward to independent AI tools and open-source
            repositories. Once you leave freeainexus.com, your interactions are
            governed by that external provider&apos;s own privacy policy and
            terms. We encourage you to avoid pasting sensitive secrets into any
            cloud AI service you have not vetted.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            6. Your Privacy Rights (GDPR &amp; CCPA/CPRA)
          </h2>
          <p>
            Depending on where you live—including the European Economic Area
            (under GDPR), the United Kingdom, or California (under
            CCPA/CPRA)—you have the right to request access to, correction of, or
            deletion of personal information we hold about you, as well as the
            right to restrict or opt out of certain data processing or
            personalized advertising. We do not sell personal information for
            monetary compensation.
          </p>
          <p>
            To exercise any privacy right or ask questions about data handling,
            please email us at{' '}
            <a
              href="mailto:contact@freeainexus.com"
              className="font-medium text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
            >
              contact@freeainexus.com
            </a>
            . We aim to respond to all privacy inquiries within 30 days.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            7. Updates to This Policy
          </h2>
          <p>
            We may update this Privacy Policy periodically as our site features,
            analytics setup, or legal obligations evolve. Any revisions will be
            posted on this page with an updated effective date. For inquiries,
            visit our{' '}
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
