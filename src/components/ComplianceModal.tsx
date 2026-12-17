import { Check, Copy, Mail, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ComplianceDocId =
  | 'methodology'
  | 'privacy'
  | 'disclosure'
  | 'submit';

interface ComplianceModalProps {
  activeDoc: ComplianceDocId | null;
  lastChecked: string;
  onSelectDoc: (doc: ComplianceDocId) => void;
  onClose: () => void;
  onCopyTemplate: (text: string) => Promise<boolean> | boolean;
}

const SUBMISSION_TEMPLATE = `Tool Name:
Official Free URL:
Category (Coding & Agents / Chat & Research / Image & Video / Music & Audio):
Free-Tier Reality (exact daily/monthly cap & card requirement):
Setup Command or Prompt Starter:
Paywall Watch Note (optional):`;

const DOC_TABS: { id: ComplianceDocId; label: string }[] = [
  { id: 'methodology', label: 'How We Verify' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'disclosure', label: 'Disclosure' },
  { id: 'submit', label: 'Submit a Tool' },
];

export function ComplianceModal({
  activeDoc,
  lastChecked,
  onSelectDoc,
  onClose,
  onCopyTemplate,
}: ComplianceModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!activeDoc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  const handleCopy = async () => {
    await onCopyTemplate(SUBMISSION_TEMPLATE);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compliance-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-[#1F2937] bg-[#0B0D11] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#1F2937] px-6 py-4">
          <div>
            <h2
              id="compliance-modal-title"
              className="font-display text-lg font-bold text-white"
            >
              freeainexus. Standards &amp; Compliance
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#9CA3AF] tabular-nums">
              freeainexus. Verified: {lastChecked}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compliance dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1F2937] text-[#9CA3AF] transition-colors hover:border-[#374151] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs inside modal */}
        <div
          role="tablist"
          aria-label="Compliance documents"
          className="flex flex-wrap gap-1.5 border-b border-[#1F2937] px-6 py-3"
        >
          {DOC_TABS.map((tab) => {
            const isActive = activeDoc === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectDoc(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#10B981] text-[#0B0D11] font-semibold'
                    : 'border border-[#1F2937] bg-white/[0.02] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#9CA3AF] space-y-4">
          {activeDoc === 'methodology' && (
            <>
              <h3 className="font-display text-base font-semibold text-white">
                Verification Methodology
              </h3>
              <p>
                Every tool on <strong className="text-white">freeainexus.</strong> is audited
                directly without corporate accounts or paid trials. Our #1 rule is separating{' '}
                <strong className="text-white">truly 100% free &amp; open-source tools</strong>{' '}
                from capped free tiers so you never hit a surprise paywall mid-project.
              </p>
              <div className="space-y-2.5 border-t border-[#1F2937] pt-3">
                <p>
                  <strong className="text-[#10B981]">100% Free &amp; Open Source (Green):</strong>{' '}
                  Usable with zero credit card, open-source self-hosted/local setups, or
                  unlimited ad-supported access (such as Freebuff, REA, Ollama, Open WebUI,
                  and Audacity OpenVINO). These always rank first across the grid and router.
                </p>
                <p>
                  <strong className="text-amber-400">Capped Free Tier (Yellow):</strong>{' '}
                  Genuinely free to start with no card required, but enforces strict daily,
                  weekly, or monthly credit caps (such as GitHub Copilot Free, Suno, or
                  Kling AI). Exact limits are labeled upfront.
                </p>
                <p>
                  <strong className="text-white">Paywall Detection:</strong> Whenever a
                  provider introduces credit-card walls, removes free refills, or shrinks
                  quotas, we flag the change in the top{' '}
                  <span className="text-white">Paywall Shield</span> ticker and route users
                  to verified 100% free &amp; open-source alternatives.
                </p>
              </div>
            </>
          )}

          {activeDoc === 'privacy' && (
            <>
              <h3 className="font-display text-base font-semibold text-white">
                Privacy Policy &amp; Terms of Use
              </h3>
              <p>
                <strong className="text-white">freeainexus.</strong> is a static-first
                informational directory. We do not require user accounts, collect personal
                profiles, or store your search queries on external servers. Search routing
                and clipboard actions execute locally inside your browser.
              </p>
              <p>
                <strong className="text-white">Cookies, Analytics &amp; Advertising:</strong>{' '}
                To keep this radar free, we may display third-party advertising partners
                (including Google AdSense, Carbon Ads, or EthicalAds) and aggregate
                privacy-preserving traffic analytics. Third-party ad networks may use cookies
                or local storage identifiers to serve relevant ads and prevent fraud. You can
                manage or opt out of personalized advertising through your browser settings or
                Google Ads Settings.
              </p>
              <p>
                <strong className="text-white">External Outbound Links &amp; Terms:</strong>{' '}
                Clicking <em>Use Free ↗</em> or partner links navigates to third-party AI
                platforms governed by their own privacy policies and terms of service. Free-tier
                limits change frequently; always review the destination provider&apos;s current
                quota and data-retention terms before submitting sensitive material.
              </p>
            </>
          )}

          {activeDoc === 'disclosure' && (
            <>
              <h3 className="font-display text-base font-semibold text-white">
                FTC Affiliate &amp; Advertising Disclosure
              </h3>
              <p>
                In compliance with FTC guidelines, <strong className="text-white">freeainexus.</strong>{' '}
                discloses that this site is reader-supported through clearly labeled sponsored
                placements (<span className="font-mono text-xs text-white">SPONSORED</span>)
                and select affiliate partnerships (including Impact, PartnerStack, and direct
                provider referral programs).
              </p>
              <p>
                When you click a secondary{' '}
                <span className="text-white">Pro / API Credits ↗</span> link or upgrade to a
                paid API tier on a partner platform, we may earn a small commission at{' '}
                <strong className="text-white">zero additional cost to you</strong>.
              </p>
              <p>
                <strong className="text-white">Editorial Independence:</strong> Sponsorships
                and affiliate relationships never buy placement in our verified free directory
                or alter a tool&apos;s <span className="text-[#10B981]">Live • Fast</span> or{' '}
                <span className="text-amber-400">Daily Cap</span> status.
              </p>
            </>
          )}

          {activeDoc === 'submit' && (
            <>
              <h3 className="font-display text-base font-semibold text-white">
                Submit a Free Tool, Report a Paywall, or Sponsor
              </h3>
              <p>
                Know a 100% free AI model or coding agent that belongs on{' '}
                <strong className="text-white">freeainexus.</strong>, spotted an outdated
                quota, or want to reserve the sponsor placement? Reach out directly with the
                template below.
              </p>

              <pre className="overflow-x-auto rounded-xl border border-[#1F2937] bg-white/[0.02] p-4 font-mono text-xs leading-relaxed text-white/90 whitespace-pre-wrap">
                {SUBMISSION_TEMPLATE}
              </pre>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`mailto:hello@freeainexus.com?subject=${encodeURIComponent(
                    'freeainexus. Tool Submission / Paywall Report'
                  )}&body=${encodeURIComponent(SUBMISSION_TEMPLATE)}`}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0B0D11] transition-opacity hover:opacity-90"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email Editorial Team</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1F2937] bg-white/[0.03] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#374151] hover:bg-white/[0.07]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                      <span className="text-[#10B981]">Copied Template!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                      <span>Copy Template</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
