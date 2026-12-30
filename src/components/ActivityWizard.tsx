import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Lightbulb,
} from 'lucide-react';
import { PIP_ACTIVITIES } from '../data/pipActivities';
import {
  EMPTY_RELIABILITY,
  generateActivityDraft,
  hasReliabilityIssue,
} from '../engine/pipEngine';
import type { ActivityResponse, ClaimMode, ReliabilityFlags } from '../types/pip';

interface ActivityWizardProps {
  mode: ClaimMode;
  responses: Record<string, ActivityResponse>;
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onUpdateResponse: (activityId: string, response: ActivityResponse) => void;
  onFinish: () => void;
}

const RELIABILITY_ITEMS: {
  key: keyof ReliabilityFlags;
  title: string;
  desc: string;
}[] = [
  {
    key: 'unsafe',
    title: 'Not safely',
    desc: 'Risk of burns, falls, choking, self-harm, or worsening symptoms.',
  },
  {
    key: 'notAcceptableStandard',
    title: 'Not to an acceptable standard',
    desc: 'Left exhausted, in severe pain, or task left incomplete.',
  },
  {
    key: 'cannotRepeat',
    title: 'Cannot repeat as needed',
    desc: 'Doing it once wipes you out so you cannot repeat it across the day.',
  },
  {
    key: 'takesTooLong',
    title: 'Takes more than twice as long',
    desc: 'Takes significantly longer than someone without your condition.',
  },
];

export function ActivityWizard({
  mode,
  responses,
  activeIndex,
  onSelectIndex,
  onUpdateResponse,
  onFinish,
}: ActivityWizardProps) {
  const [copied, setCopied] = useState(false);
  const activity = PIP_ACTIVITIES[activeIndex];
  const current: ActivityResponse = responses[activity.id] ?? {
    activityId: activity.id,
    selectedDescriptorId: '',
    overHalfDays: true,
    reliability: { ...EMPTY_RELIABILITY },
    frequencyNote: '',
    badDayNote: '',
    aidsUsed: '',
    helpNeeded: '',
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowRight' && activeIndex < PIP_ACTIVITIES.length - 1) {
        e.preventDefault();
        onSelectIndex(activeIndex + 1);
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        e.preventDefault();
        onSelectIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, onSelectIndex]);

  const selectedDescriptor = activity.descriptors.find(
    (d) => d.id === current.selectedDescriptorId,
  );
  const draft = generateActivityDraft(activity, current, mode);
  const reliabilityTriggeredOnZero =
    selectedDescriptor?.points === 0 && hasReliabilityIssue(current.reliability);

  const patch = (partial: Partial<ActivityResponse>) => {
    onUpdateResponse(activity.id, { ...current, ...partial });
  };

  const toggleReliability = (key: keyof ReliabilityFlags) => {
    patch({
      reliability: {
        ...current.reliability,
        [key]: !current.reliability[key],
      },
    });
  };

  const appendAid = (aid: string) => {
    const existing = current.aidsUsed.trim();
    if (existing.toLowerCase().includes(aid.toLowerCase())) return;
    patch({ aidsUsed: existing ? `${existing}, ${aid}` : aid });
  };

  const handleCopyDraft = async () => {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      {/* Quiet Structural Sidebar */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div className="mb-3 flex items-center justify-between px-2">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Activities
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              {Object.values(responses).filter((r) => r.selectedDescriptorId).length}/12
            </span>
          </div>

          <div className="space-y-4">
            {(['daily_living', 'mobility'] as const).map((comp) => (
              <div key={comp}>
                <p className="mb-1 px-2 font-mono text-[10px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
                  {comp === 'daily_living' ? 'Daily Living (01–10)' : 'Mobility (11–12)'}
                </p>
                <nav className="space-y-0.5">
                  {PIP_ACTIVITIES.map((item, idx) => {
                    if (item.component !== comp) return null;
                    const resp = responses[item.id];
                    const desc = item.descriptors.find((d) => d.id === resp?.selectedDescriptorId);
                    const pts = resp?.overHalfDays && desc ? desc.points : 0;
                    const isActive = idx === activeIndex;
                    const isDone = Boolean(resp?.selectedDescriptorId);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                          isActive
                            ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              isActive
                                ? 'bg-[var(--accent)]'
                                : isDone
                                  ? 'bg-emerald-500'
                                  : 'bg-[var(--border-strong)]'
                            }`}
                          />
                          <span className="truncate">{item.title}</span>
                        </span>
                        {isDone && (
                          <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                            {pts}p
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2.5 hidden px-1 font-mono text-[10px] text-[var(--text-muted)] lg:block">
          Tip: <kbd className="rounded border border-[var(--border-hairline)] px-1 py-0.5">Alt</kbd> +{' '}
          <kbd className="rounded border border-[var(--border-hairline)] px-1 py-0.5">&larr;</kbd>{' '}
          <kbd className="rounded border border-[var(--border-hairline)] px-1 py-0.5">&rarr;</kbd> to switch
        </p>
      </aside>

      {/* Main Activity Workbench */}
      <div className="min-w-0 space-y-6">
        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-7">
          {/* Header Meta */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
            <span className="font-mono text-xs font-medium text-[var(--accent-text)]">
              {activity.pip2Question}
            </span>
            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {String(activity.number).padStart(2, '0')} / 12
            </span>
          </div>

          <h2 className="mt-4 text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {activity.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {activity.plainEnglishSummary}
          </p>

          {/* GOV.UK-style left-accented guidance */}
          <div className="mt-4 flex gap-3 border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
            <p>
              <strong className="font-semibold text-[var(--text-primary)]">What DWP checks:</strong>{' '}
              {activity.dwpFocusTip}
            </p>
          </div>

          {/* Descriptor Selection — Structured Hairline Rows */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                Select matching descriptor
              </h3>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Indicative pts
              </span>
            </div>

            <div className="mt-2.5 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-lg border border-[var(--border-hairline)]">
              {activity.descriptors.map((desc) => {
                const selected = current.selectedDescriptorId === desc.id;
                return (
                  <button
                    key={desc.id}
                    type="button"
                    onClick={() => patch({ selectedDescriptorId: desc.id })}
                    className={`flex w-full items-start justify-between gap-4 p-3.5 text-left transition ${
                      selected
                        ? 'bg-[var(--accent-soft)]'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex h-5 w-7 shrink-0 items-center justify-center rounded font-mono text-[11px] font-semibold uppercase ${
                          selected
                            ? 'bg-[var(--accent)] text-white dark:text-slate-950'
                            : 'border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {desc.id}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {desc.plainEnglish}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                          {desc.text}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                        selected ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      +{desc.points}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 50% Rule Toggle */}
          <div className="mt-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={current.overHalfDays}
                onChange={(e) => patch({ overHalfDays: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
              />
              <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">
                  Applies on more than 50% of days
                </strong>{' '}
                — Required for a descriptor to count toward your PIP score over a 12-month period.
              </span>
            </label>
          </div>

          {/* Reliability Criteria */}
          <div className="mt-6 border-t border-[var(--border-hairline)] pt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              Reliability Criteria &middot; Regulation 4(2A)
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              If you cannot complete this task reliably across all four rules below, DWP must
              treat you as unable to do it.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {RELIABILITY_ITEMS.map((item) => {
                const checked = current.reliability[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition ${
                      checked
                        ? 'border-amber-500/60 bg-amber-500/10'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleReliability(item.key)}
                      className="mt-0.5 h-4 w-4 rounded accent-amber-500"
                    />
                    <span className="text-xs text-[var(--text-secondary)]">
                      <strong className="block font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </strong>
                      {item.desc}
                    </span>
                  </label>
                );
              })}
            </div>

            {reliabilityTriggeredOnZero && (
              <div className="mt-3 flex gap-3 border-l-2 border-amber-500 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p>
                  <strong>Reliability check:</strong> You chose a 0-point descriptor, but flagged a
                  reliability barrier above. Consider selecting a descriptor that reflects the aids,
                  prompting, or help you genuinely need to do this reliably.
                </p>
              </div>
            )}
          </div>

          {/* Structured Notes */}
          <div className="mt-6 grid gap-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Frequency (good vs. bad days)
              </label>
              <input
                type="text"
                value={current.frequencyNote}
                onChange={(e) => patch({ frequencyNote: e.target.value })}
                placeholder="e.g. 5–6 days a week"
                className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Aids or appliances used
              </label>
              <input
                type="text"
                value={current.aidsUsed}
                onChange={(e) => patch({ aidsUsed: e.target.value })}
                placeholder="e.g. Perching stool, grab rail"
                className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activity.exampleAids.map((aid) => (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => appendAid(aid)}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    + {aid}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Help, prompting, or supervision needed
              </label>
              <input
                type="text"
                value={current.helpNeeded}
                onChange={(e) => patch({ helpNeeded: e.target.value })}
                placeholder="e.g. My partner reminds me to eat, checks the hob is off, or steadies me."
                className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Concrete example of a bad day
              </label>
              <textarea
                rows={3}
                value={current.badDayNote}
                onChange={(e) => patch({ badDayNote: e.target.value })}
                placeholder="e.g. Last week I dropped a hot pan due to hand tremors and had to rest for two hours."
                className="mt-1.5 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Live PIP2 Draft Output */}
        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              <h3 className="font-mono text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                Live Draft &middot; {activity.pip2Question}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCopyDraft}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
            {draft}
          </p>
        </section>

        {/* Bottom Step Controls */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onSelectIndex(activeIndex - 1)}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          {activeIndex < PIP_ACTIVITIES.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(activeIndex + 1)}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] dark:text-slate-950"
            >
              Next Activity
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] dark:text-slate-950"
            >
              Review Full Draft &amp; Benefits
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
