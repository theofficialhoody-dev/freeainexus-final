import { Check, Mail, Send } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

type InquiryType =
  | 'Submit a Free Tool'
  | 'Report Paywall / Limit Change'
  | 'General Inquiry';

const INQUIRY_TYPES: InquiryType[] = [
  'Submit a Free Tool',
  'Report Paywall / Limit Change',
  'General Inquiry',
];

export function ContactPage() {
  const [inquiryType, setInquiryType] = useState<InquiryType>(
    'Submit a Free Tool'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [toolName, setToolName] = useState('');
  const [toolUrl, setToolUrl] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const typeParam = params.get('type');
    const issueParam = params.get('issue');
    const toolParam = params.get('tool');
    const urlParam = params.get('url');

    if (issueParam === 'paywall' || typeParam === 'report' || toolParam) {
      setInquiryType('Report Paywall / Limit Change');
    }
    if (toolParam) {
      setToolName(toolParam);
      setMessage(
        `Reporting a paywall or outdated free-tier limit for ${toolParam}:\n\n`
      );
    }
    if (urlParam) {
      setToolUrl(urlParam);
    }
  }, []);

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(`[FreeAI Nexus] ${inquiryType}`);
    const bodyLines = [
      `Type: ${inquiryType}`,
      name.trim() ? `Name: ${name.trim()}` : '',
      email.trim() ? `Reply Email: ${email.trim()}` : '',
      toolName.trim() ? `Tool Name: ${toolName.trim()}` : '',
      toolUrl.trim() ? `Tool URL: ${toolUrl.trim()}` : '',
      '',
      message.trim(),
    ].filter(Boolean);
    return `mailto:contact@freeainexus.com?subject=${subject}&body=${encodeURIComponent(
      bodyLines.join('\n')
    )}`;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#10B981]">
          Contact Us
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Get in Touch
        </h1>
        <p className="text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
          Found a genuinely free AI tool we missed? Spotted a sneaky paywall or
          broken link? Reach us directly at{' '}
          <a
            href="mailto:contact@freeainexus.com"
            className="font-medium text-[#10B981] underline underline-offset-4 hover:text-emerald-300"
          >
            contact@freeainexus.com
          </a>{' '}
          or prepare your message below.
        </p>
      </header>

      <div className="nexus-machined-slab rounded-3xl p-6 sm:p-9">
        {submitted ? (
          <div className="space-y-5 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]">
              <Check className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-white">
                Inquiry Ready to Send
              </h2>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-[#CBD5E1]">
                Because FreeAI Nexus runs as a fast, privacy-first static site
                with zero server form tracking, click below to launch your email
                app pre-filled directly to{' '}
                <strong className="text-white">contact@freeainexus.com</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={buildMailtoHref()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 font-display text-sm font-semibold text-[#06080B] transition-colors hover:bg-emerald-400"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Send via Email App</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                  setToolUrl('');
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 font-mono text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/30 hover:text-white"
              >
                Edit Message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Inquiry Type */}
            <fieldset className="space-y-2.5">
              <legend className="font-mono text-xs font-medium tracking-wider text-[#9CA3AF] uppercase">
                Inquiry Type
              </legend>
              <div className="flex flex-wrap gap-2">
                {INQUIRY_TYPES.map((type) => {
                  const active = inquiryType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setInquiryType(type)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                        active
                          ? 'border-[#10B981] bg-[#10B981] text-[#06080B]'
                          : 'border-white/12 bg-white/[0.03] text-[#CBD5E1] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="block font-mono text-xs text-[#9CA3AF]"
                >
                  Name (optional)
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="w-full rounded-xl border border-white/12 bg-[#0B0D11]/55 px-4 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/50 focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="block font-mono text-xs text-[#9CA3AF]"
                >
                  Your Email (optional)
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/12 bg-[#0B0D11]/55 px-4 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/50 focus:border-[#10B981] focus:outline-none"
                />
              </div>
            </div>

            {inquiryType !== 'General Inquiry' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-tool-name"
                    className="block font-mono text-xs text-[#9CA3AF]"
                  >
                    Tool Name
                  </label>
                  <input
                    id="contact-tool-name"
                    type="text"
                    value={toolName}
                    onChange={(e) => setToolName(e.target.value)}
                    placeholder="e.g., Kontiki"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D11]/55 px-4 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/50 focus:border-[#10B981] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-url"
                    className="block font-mono text-xs text-[#9CA3AF]"
                  >
                    Tool URL (optional)
                  </label>
                  <input
                    id="contact-url"
                    type="url"
                    value={toolUrl}
                    onChange={(e) => setToolUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D11]/55 px-4 py-2.5 text-sm text-white placeholder:text-[#9CA3AF]/50 focus:border-[#10B981] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className="block font-mono text-xs text-[#9CA3AF]"
              >
                Details *
              </label>
              <textarea
                id="contact-message"
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  inquiryType === 'Submit a Free Tool'
                    ? 'Tell us what the tool does, confirm whether it requires a sign-up or credit card, and note any daily free limits.'
                    : inquiryType === 'Report Paywall / Limit Change'
                      ? 'Tell us which tool changed pricing, added a paywall, or updated its daily cap so our team can re-audit it.'
                      : 'How can we help?'
                }
                className="w-full resize-y rounded-xl border border-white/12 bg-[#0B0D11]/55 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-[#9CA3AF]/50 focus:border-[#10B981] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#9CA3AF]">
                <Mail className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                contact@freeainexus.com
              </span>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10B981] px-6 py-2.5 font-display text-sm font-semibold text-[#06080B] shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)] transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Prepare Email</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
