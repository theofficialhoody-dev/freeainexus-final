import { ArrowLeft, Check, Copy, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RadarModel } from '../types/radar';
import { buildLlmsTxt } from '../utils/agentExport';
import { AppLink } from '../utils/navigation';

interface LlmsTxtPageProps {
  models: RadarModel[];
  lastChecked: string;
  onCopyText: (text: string, customToast?: string) => Promise<void> | void;
}

export function LlmsTxtPage({
  models,
  lastChecked,
  onCopyText,
}: LlmsTxtPageProps) {
  const [copied, setCopied] = useState(false);

  const content = useMemo(
    () => buildLlmsTxt(models, lastChecked),
    [models, lastChecked]
  );

  const handleCopy = async () => {
    await onCopyText(content, 'Copied llms.txt Markdown for agents.');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llms.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Machine-readable llms.txt directory"
      className="mx-auto flex max-w-4xl flex-col gap-5 pt-2"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <AppLink
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8FA199] transition-colors hover:text-emerald-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Build</span>
          </AppLink>
          <h1 className="mt-2 font-display text-[26px] font-semibold tracking-[-0.025em] text-[#F4F7F5] sm:text-[32px]">
            /llms.txt
          </h1>
          <p className="mt-1 text-[13px] text-[#8FA199]">
            Clean Markdown index of all {models.length} audited $0 AI tools for
            AI agents and crawlers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="nexus-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-xs font-semibold text-[#050807] hover:bg-emerald-400"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="nexus-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 text-xs font-medium text-[#CBD5D0] hover:border-emerald-400/45 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </button>
        </div>
      </div>

      <pre className="nexus-machined-slab max-h-[65vh] overflow-auto rounded-2xl p-4 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-words text-[#CBD5D0] sm:p-5 sm:text-xs">
        {content}
      </pre>
    </section>
  );
}
