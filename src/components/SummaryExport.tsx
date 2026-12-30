import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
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
import type { AssessmentSession, AwardTier } from '../types/pip';

interface SummaryExportProps {
  session: AssessmentSession;
  onEditActivity: (index: number) => void;
  onImportSession: (session: AssessmentSession) => void;
}

function tierBadge(tier: AwardTier) {
  if (tier === 'enhanced') {
    return {
      label: 'Enhanced Rate (Indicative)',
      className: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    };
  }
  if (tier === 'standard') {
    return {
      label: 'Standard Rate (Indicative)',
      className: 'bg-teal-100 text-teal-900 border-teal-200',
    };
  }
  return {
    label: 'Below 8-pt Threshold',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };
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

  const dailyBadge = tierBadge(scores.dailyLiving.tier);
  const mobilityBadge = tierBadge(scores.mobility.tier);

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
      {/* Indicative Scorecards */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-600 uppercase">Daily Living</h2>
            <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${dailyBadge.className}`}>
              {dailyBadge.label}
            </span>
          </div>
          <p className="mt-3 text-4xl font-bold text-slate-900">
            {scores.dailyLiving.points}{' '}
            <span className="text-base font-normal text-slate-500">indicative points</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {scores.dailyLiving.answeredCount} of {scores.dailyLiving.totalActivities} activities
            completed &bull; 8–11 Standard, 12+ Enhanced
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-600 uppercase">Mobility</h2>
            <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${mobilityBadge.className}`}>
              {mobilityBadge.label}
            </span>
          </div>
          <p className="mt-3 text-4xl font-bold text-slate-900">
            {scores.mobility.points}{' '}
            <span className="text-base font-normal text-slate-500">indicative points</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {scores.mobility.answeredCount} of {scores.mobility.totalActivities} activities
            completed &bull; 8–11 Standard, 12+ Enhanced
          </p>
        </div>
      </section>

      {/* Export Action Bar */}
      <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-900/15 bg-teal-50/60 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3a47]"
          >
            {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedAll ? 'Copied full draft' : 'Copy full draft'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5" />
            Save local backup
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            Restore backup
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
        {importError && <p className="w-full text-xs font-medium text-red-700">{importError}</p>}
      </section>

      {/* Full Printable PIP2 Draft */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Your Structured PIP2 Draft</h2>
        <p className="mt-1 text-sm text-slate-600">
          Review every paragraph so it reflects your exact lived experience before copying onto
          your official form.
        </p>

        {session.conditionSummary.trim() && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Conditions &amp; Overview
            </p>
            <p className="mt-1 text-sm text-slate-800">{session.conditionSummary}</p>
          </div>
        )}

        <div className="mt-6 space-y-4">
          {PIP_ACTIVITIES.map((activity, idx) => {
            const resp = session.responses[activity.id];
            const desc = activity.descriptors.find((d) => d.id === resp?.selectedDescriptorId);
            const pts = resp?.overHalfDays && desc ? desc.points : 0;
            const draft = generateActivityDraft(activity, resp, session.mode);

            return (
              <div
                key={activity.id}
                className="print-break-inside-avoid rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {activity.pip2Question}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {pts} pts
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditActivity(idx)}
                      className="no-print text-xs font-semibold text-[#0F4C5C] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                {desc && (
                  <p className="mt-1 text-xs text-slate-500">
                    Matched ({desc.id.toUpperCase()}): {desc.text}
                  </p>
                )}
                <p className="mt-2 text-sm leading-relaxed text-slate-800">{draft}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalised Evidence Checklist */}
      <section className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Supporting Evidence Checklist</h2>
        <p className="mt-1 text-sm text-slate-600">
          Tailored to the answers you entered. You do not need every item—send copies, never
          originals.
        </p>
        <div className="mt-4 space-y-3">
          {evidence.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={Boolean(checkedEvidence[item.id])}
                onChange={(e) =>
                  setCheckedEvidence((prev) => ({ ...prev, [item.id]: e.target.checked }))
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F4C5C]"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      item.priority === 'essential'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Related UK Benefits */}
      <section className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Other UK Benefits &amp; Support to Check</h2>
        <p className="mt-1 text-sm text-slate-600">
          Based on your answers, these official UK entitlements may also be relevant.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {benefits.map((b) => (
            <a
              key={b.id}
              href={b.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#0F4C5C] hover:bg-teal-50/30"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#0F4C5C]">
                    {b.name}
                  </h3>
                  <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#0F4C5C]" />
                </div>
                <p className="mt-1 text-xs text-slate-600">{b.summary}</p>
              </div>
              <p className="mt-3 text-xs font-medium text-teal-900">{b.whyRelevant}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
