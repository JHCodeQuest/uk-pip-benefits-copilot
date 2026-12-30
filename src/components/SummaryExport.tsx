import { useState } from 'react';
import { PIP_ACTIVITIES } from '../data/pipActivities';
import {
  calculateScores,
  generateActivityDraft,
  generateFullMarkdownExport,
  getEvidenceChecklist,
  getRelatedBenefits,
} from '../engine/pipEngine';
import type { AssessmentSession, AwardTier, ComponentScore } from '../types/pip';

interface SummaryExportProps {
  session: AssessmentSession;
  onEditActivity: (index: number) => void;
  onImportSession: (session: AssessmentSession) => void;
}

function tierText(tier: AwardTier) {
  if (tier === 'enhanced') return 'Enhanced rate (12+ pts)';
  if (tier === 'standard') return 'Standard rate (8–11 pts)';
  return 'Below 8-point threshold';
}

function ThresholdBlock({ title, score }: { title: string; score: ComponentScore }) {
  const pct = Math.min(100, (score.points / 16) * 100);
  const qualifies = score.tier !== 'none';

  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--ink)]">{title}</h2>
        <span
          className={`text-xs font-medium ${
            qualifies ? 'text-[var(--positive)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          {tierText(score.tier)}
        </span>
      </div>

      <div className="mt-2 flex items-baseline justify-between">
        <p className="font-serif text-4xl font-medium tabular-nums text-[var(--ink)]">
          {score.points}{' '}
          <span className="font-sans text-sm font-normal text-[var(--ink-muted)]">
            indicative points
          </span>
        </p>
        <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {score.answeredCount}/{score.totalActivities} completed
        </span>
      </div>

      <div className="mt-4">
        <div className="relative h-1.5 w-full bg-[var(--wash)]">
          <div
            className={`h-full transition-all duration-300 ${
              qualifies ? 'bg-[var(--positive)]' : 'bg-[var(--ink)]'
            }`}
            style={{ width: `${pct}%` }}
          />
          <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--ink-muted)]" />
          <div className="absolute inset-y-0 left-3/4 w-px bg-[var(--ink-muted)]" />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          <span>0</span>
          <span>8 Standard</span>
          <span>12 Enhanced</span>
          <span>16+</span>
        </div>
      </div>
    </div>
  );
}

export function SummaryExport({
  session,
  onEditActivity,
  onImportSession,
}: SummaryExportProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const [checkedEvidence, setCheckedEvidence] = useState<Record<string, boolean>>({});
  const [importError, setImportError] = useState('');

  const scores = calculateScores(session.responses);
  const evidence = getEvidenceChecklist(session);
  const benefits = getRelatedBenefits(session, scores);
  const markdown = generateFullMarkdownExport(session);

  const handleCopyAll = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pip-draft-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(session, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pip-copilot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AssessmentSession;
      if (!parsed || typeof parsed !== 'object' || !parsed.responses) {
        throw new Error('Invalid backup format');
      }
      onImportSession(parsed);
      setImportError('');
    } catch {
      setImportError('Could not read that backup file. Please choose a valid JSON export.');
    }
  };

  return (
    <div className="space-y-12">
      <h1 className="sr-only">PIP2 Draft, Supporting Evidence, and UK Benefits Summary</h1>

      {/* Editorial Ledger Score Summary */}
      <section className="grid gap-8 border-y-2 border-[var(--rule-strong)] py-6 sm:grid-cols-2 sm:divide-x sm:divide-[var(--rule)]">
        <div className="sm:pr-8">
          <ThresholdBlock title="Daily Living" score={scores.dailyLiving} />
        </div>
        <div className="sm:pl-8">
          <ThresholdBlock title="Mobility" score={scores.mobility} />
        </div>
      </section>

      {/* Clean Action Bar */}
      <section className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyAll}
            className="rounded-[3px] bg-[var(--action-bg)] px-4 py-2 text-sm font-medium text-[var(--action-fg)] transition hover:bg-[var(--action-bg-hover)]"
          >
            {copiedAll ? 'Copied full draft' : 'Copy full draft'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--rule-strong)]"
          >
            Download Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--rule-strong)]"
          >
            Print / Save PDF
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-[var(--ink-secondary)]">
          <button
            type="button"
            onClick={handleExportJson}
            className="underline underline-offset-4 hover:text-[var(--ink)]"
          >
            Save JSON backup
          </button>
          <label className="cursor-pointer underline underline-offset-4 hover:text-[var(--ink)]">
            Restore backup
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {copiedAll ? 'Full PIP2 draft copied to clipboard.' : ''}
        </span>
        {importError && (
          <p role="alert" className="w-full text-xs font-medium text-[var(--warn)]">
            {importError}
          </p>
        )}
      </section>

      {/* Structured PIP2 Draft */}
      <section>
        <div className="border-b border-[var(--rule-strong)] pb-3">
          <h2 className="font-serif text-2xl font-medium text-[var(--ink)]">
            Your PIP2 Draft Responses
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Check every paragraph against your lived experience before copying onto your official
            form.
          </p>
        </div>

        {session.conditionSummary.trim() && (
          <div className="border-b border-[var(--rule)] bg-[var(--wash)] px-4 py-4">
            <p className="text-xs font-semibold text-[var(--ink)]">Conditions &amp; overview</p>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">{session.conditionSummary}</p>
          </div>
        )}

        <div className="divide-y divide-[var(--rule)]">
          {PIP_ACTIVITIES.map((activity, idx) => {
            const resp = session.responses[activity.id];
            const desc = activity.descriptors.find((d) => d.id === resp?.selectedDescriptorId);
            const pts = resp?.overHalfDays && desc ? desc.points : 0;
            const draft = generateActivityDraft(activity, resp, session.mode);

            return (
              <article key={activity.id} className="print-break-inside-avoid py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">
                    {activity.pip2Question}
                    {desc && (
                      <span className="ml-2 font-mono text-xs font-normal text-[var(--ink-muted)]">
                        Descriptor {desc.id.toUpperCase()}
                      </span>
                    )}
                  </h3>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                      {pts} pts
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditActivity(idx)}
                      className="no-print text-[var(--ink)] underline underline-offset-4 hover:opacity-75"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {draft}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Evidence Checklist & Related UK Benefits */}
      <div className="grid gap-12 border-t border-[var(--rule)] pt-10 lg:grid-cols-2">
        <section className="print-break-inside-avoid">
          <h2 className="font-serif text-xl font-medium text-[var(--ink)]">
            Supporting evidence checklist
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Tailored to your answers. Always send copies, never originals.
          </p>
          <div className="mt-5 divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
            {evidence.map((item) => (
              <label key={item.id} className="flex cursor-pointer items-start gap-3 py-4">
                <input
                  type="checkbox"
                  checked={Boolean(checkedEvidence[item.id])}
                  onChange={(e) =>
                    setCheckedEvidence((prev) => ({ ...prev, [item.id]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--ink)]"
                />
                <span>
                  <span className="block text-sm font-medium text-[var(--ink)]">
                    {item.title}
                    {item.priority === 'essential' && (
                      <span className="ml-2 text-xs font-normal text-[var(--warn)]">
                        (Essential)
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.reason}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="no-print">
          <h2 className="font-serif text-xl font-medium text-[var(--ink)]">
            Other UK benefits to check
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Official GOV.UK entitlements that may also apply.
          </p>
          <div className="mt-5 divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
            {benefits.map((b) => (
              <a
                key={b.id}
                href={b.url}
                target="_blank"
                rel="noreferrer"
                className="group block py-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-medium text-[var(--ink)] underline-offset-4 group-hover:underline">
                    {b.name}
                  </h3>
                  <span className="text-xs text-[var(--ink-muted)]">GOV.UK ↗</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {b.summary}
                </p>
                <p className="mt-1 text-xs text-[var(--positive)]">{b.whyRelevant}</p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
