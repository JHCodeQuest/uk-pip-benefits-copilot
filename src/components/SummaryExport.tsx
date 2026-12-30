import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Printer,
  Upload,
} from 'lucide-react';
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

function tierMeta(tier: AwardTier) {
  if (tier === 'enhanced') {
    return {
      label: 'ENHANCED (12+)',
      badgeClass:
        'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (tier === 'standard') {
    return {
      label: 'STANDARD (8–11)',
      badgeClass:
        'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]',
    };
  }
  return {
    label: 'BELOW THRESHOLD',
    badgeClass:
      'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  };
}

function ThresholdMeter({ title, score }: { title: string; score: ComponentScore }) {
  const meta = tierMeta(score.tier);
  // Visual cap at 16 pts so 8 (50%) and 12 (75%) sit at clear geometric landmarks
  const pct = Math.min(100, (score.points / 16) * 100);

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
          {title}
        </span>
        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${meta.badgeClass}`}>
          {meta.label}
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <p className="font-mono text-3xl font-bold tabular-nums text-[var(--text-primary)]">
          {score.points}
          <span className="ml-1.5 font-sans text-xs font-normal text-[var(--text-muted)]">
            indicative pts
          </span>
        </p>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {score.answeredCount}/{score.totalActivities} answered
        </span>
      </div>

      {/* Segmented Threshold Bar (8 = 50%, 12 = 75%) */}
      <div className="mt-4">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute inset-y-0 left-1/2 w-px bg-[var(--border-strong)]"
            title="8 pts: Standard Rate"
          />
          <div
            className="absolute inset-y-0 left-3/4 w-px bg-[var(--border-strong)]"
            title="12 pts: Enhanced Rate"
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
          <span>0</span>
          <span>8 STD</span>
          <span>12 ENH</span>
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
    <div className="space-y-8">
      {/* Threshold Scorecards */}
      <section className="grid gap-4 sm:grid-cols-2">
        <ThresholdMeter title="Daily Living Component" score={scores.dailyLiving} />
        <ThresholdMeter title="Mobility Component" score={scores.mobility} />
      </section>

      {/* Toolbar */}
      <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] dark:text-slate-950"
          >
            {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedAll ? 'Copied full draft' : 'Copy full draft'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileJson className="h-3.5 w-3.5" />
            Backup JSON
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]">
            <Upload className="h-3.5 w-3.5" />
            Restore
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>

        {importError && <p className="w-full text-xs font-medium text-red-500">{importError}</p>}
      </section>

      {/* Structured PIP2 Document Table */}
      <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Structured PIP2 Draft
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Verify every statement reflects your exact lived experience before submitting to DWP.
          </p>
        </div>

        {session.conditionSummary.trim() && (
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-3.5 sm:px-6">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Conditions &amp; Overview
            </p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">{session.conditionSummary}</p>
          </div>
        )}

        <div className="divide-y divide-[var(--border-hairline)]">
          {PIP_ACTIVITIES.map((activity, idx) => {
            const resp = session.responses[activity.id];
            const desc = activity.descriptors.find((d) => d.id === resp?.selectedDescriptorId);
            const pts = resp?.overHalfDays && desc ? desc.points : 0;
            const draft = generateActivityDraft(activity, resp, session.mode);

            return (
              <div
                key={activity.id}
                className="print-break-inside-avoid px-5 py-4 sm:px-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {activity.pip2Question}
                    </span>
                    {desc && (
                      <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                        {desc.id}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                      {pts} pts
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditActivity(idx)}
                      className="no-print text-xs font-medium text-[var(--accent-text)] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {draft}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Evidence Checklist + Related UK Benefits side by side on desktop */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="print-break-inside-avoid rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-hairline)] px-5 py-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Supporting Evidence Checklist
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Tailored to your answers. Always send copies—never originals.
            </p>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {evidence.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-start gap-3 px-5 py-3.5 transition hover:bg-[var(--bg-hover)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checkedEvidence[item.id])}
                  onChange={(e) =>
                    setCheckedEvidence((prev) => ({ ...prev, [item.id]: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded accent-[var(--accent)]"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        item.priority === 'essential'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.reason}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </section>

        <section className="no-print rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-hairline)] px-5 py-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Related UK Benefits to Check
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Official GOV.UK entitlements matched to your profile.
            </p>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {benefits.map((b) => (
              <a
                key={b.id}
                href={b.url}
                target="_blank"
                rel="noreferrer"
                className="group block px-5 py-3.5 transition hover:bg-[var(--bg-hover)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                    {b.name}
                  </h3>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-text)]" />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {b.summary}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-[var(--accent-text)]">
                  {b.whyRelevant}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
