import { useEffect, useState } from 'react';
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
    <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
      {/* Table of Contents Index (Borderless Editorial Style) */}
      <aside className="lg:sticky lg:top-8 lg:self-start">
        <div className="space-y-6">
          {(['daily_living', 'mobility'] as const).map((comp) => (
            <div key={comp}>
              <p className="mb-2 border-b border-[var(--rule)] pb-1.5 text-xs font-semibold text-[var(--ink)]">
                {comp === 'daily_living' ? 'Daily Living (1–10)' : 'Mobility (11–12)'}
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
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => onSelectIndex(idx)}
                      className={`flex w-full items-baseline justify-between gap-2 border-l-2 py-1.5 pl-3 pr-1 text-left text-xs transition ${
                        isActive
                          ? 'border-[var(--rule-strong)] font-semibold text-[var(--ink)]'
                          : 'border-transparent text-[var(--ink-secondary)] hover:border-[var(--rule)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="truncate">
                        {item.number}. {item.title}
                      </span>
                      {isDone && (
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                          {pts}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Activity Sheet */}
      <div className="min-w-0 space-y-10">
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>{activity.pip2Question}</span>
            <span className="font-mono tabular-nums">
              Activity {activity.number} of {PIP_ACTIVITIES.length}
            </span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--ink)]">
            {activity.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {activity.plainEnglishSummary}
          </p>

          <div className="mt-5 border-l-2 border-[var(--rule-strong)] bg-[var(--wash)] px-4 py-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <strong className="font-medium text-[var(--ink)]">What DWP looks for:</strong>{' '}
            {activity.dwpFocusTip}
          </div>

          {/* Descriptors */}
          <div className="mt-8">
            <div className="flex items-baseline justify-between border-b border-[var(--rule-strong)] pb-2">
              <h2 id="descriptor-heading" className="text-sm font-semibold text-[var(--ink)]">
                Choose what best matches most days
              </h2>
              <span className="font-mono text-xs text-[var(--ink-muted)]">Points</span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="descriptor-heading"
              className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]"
            >
              {activity.descriptors.map((desc) => {
                const selected = current.selectedDescriptorId === desc.id;
                return (
                  <button
                    key={desc.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => patch({ selectedDescriptorId: desc.id })}
                    className={`flex w-full items-start justify-between gap-4 px-2 py-4 text-left transition ${
                      selected ? 'bg-[var(--wash)]' : 'hover:bg-[var(--wash)]/50'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected ? 'border-[var(--ink)]' : 'border-[var(--ink-muted)]'
                        }`}
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-[var(--ink)]" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ink)]">
                          {desc.plainEnglish}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                          Descriptor {desc.id.toUpperCase()}: {desc.text}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--ink-secondary)]">
                      {desc.points} pts
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 50% Rule */}
          <div className="mt-6">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={current.overHalfDays}
                onChange={(e) => patch({ overHalfDays: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[var(--ink)]"
              />
              <span className="text-sm text-[var(--ink-secondary)]">
                <strong className="font-medium text-[var(--ink)]">
                  Applies on more than 50% of days
                </strong>{' '}
                — Required under PIP rules for a descriptor to score over a 12-month period.
              </span>
            </label>
          </div>

          {/* Reliability Criteria */}
          <div className="mt-8 border-t border-[var(--rule)] pt-7">
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Reliability check (Regulation 4(2A))
            </h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Tick any barrier that applies when you attempt this task. If you cannot complete it
              reliably, DWP must treat you as unable to do it.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {RELIABILITY_ITEMS.map((item) => {
                const checked = current.reliability[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex cursor-pointer items-start gap-3 rounded-[3px] border p-3.5 transition ${
                      checked
                        ? 'border-[var(--warn)] bg-[var(--warn-soft)]'
                        : 'border-[var(--control-border)] bg-[var(--sheet)] hover:border-[var(--rule-strong)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleReliability(item.key)}
                      className="mt-0.5 h-4 w-4 accent-[var(--warn)]"
                    />
                    <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                      <strong className="block text-sm font-medium text-[var(--ink)]">
                        {item.title}
                      </strong>
                      {item.desc}
                    </span>
                  </label>
                );
              })}
            </div>

            {reliabilityTriggeredOnZero && (
              <div className="mt-4 border-l-2 border-[var(--warn)] bg-[var(--warn-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)]">
                <strong>Reliability note:</strong> You selected a 0-point option, but ticked a
                reliability barrier above. Consider selecting a descriptor above that reflects the
                aids, prompting, or help you need to do this reliably.
              </div>
            )}
          </div>

          {/* Notes & Examples */}
          <div className="mt-8 grid gap-5 border-t border-[var(--rule)] pt-7 sm:grid-cols-2">
            <div>
              <label htmlFor="pip-frequency" className="block text-sm font-medium text-[var(--ink)]">
                How often does this happen?
              </label>
              <input
                id="pip-frequency"
                type="text"
                value={current.frequencyNote}
                onChange={(e) => patch({ frequencyNote: e.target.value })}
                placeholder="e.g. 5–6 days a week"
                className="mt-1.5 w-full rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--rule-strong)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pip-aids" className="block text-sm font-medium text-[var(--ink)]">
                Aids or appliances used
              </label>
              <input
                id="pip-aids"
                type="text"
                value={current.aidsUsed}
                onChange={(e) => patch({ aidsUsed: e.target.value })}
                placeholder="e.g. Perching stool, grab rail"
                className="mt-1.5 w-full rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--rule-strong)] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activity.exampleAids.map((aid) => (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => appendAid(aid)}
                    className="rounded-[2px] border border-[var(--control-border)] bg-[var(--wash)] px-2 py-0.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
                  >
                    + {aid}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pip-help" className="block text-sm font-medium text-[var(--ink)]">
                Help, prompting, or supervision from another person
              </label>
              <input
                id="pip-help"
                type="text"
                value={current.helpNeeded}
                onChange={(e) => patch({ helpNeeded: e.target.value })}
                placeholder="e.g. My partner reminds me to eat, checks the hob is off, or steadies me."
                className="mt-1.5 w-full rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--rule-strong)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pip-bad-day" className="block text-sm font-medium text-[var(--ink)]">
                Concrete example of a bad day
              </label>
              <textarea
                id="pip-bad-day"
                rows={3}
                value={current.badDayNote}
                onChange={(e) => patch({ badDayNote: e.target.value })}
                placeholder="e.g. Last week I dropped a hot pan due to hand tremors and had to rest for two hours."
                className="mt-1.5 w-full rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--rule-strong)] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Live Draft Sheet */}
        <section className="border-t-2 border-[var(--rule-strong)] bg-[var(--sheet)] p-6 shadow-2xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-base font-medium text-[var(--ink)]">
              Draft paragraph — {activity.pip2Question}
            </h3>
            <button
              type="button"
              onClick={handleCopyDraft}
              className="text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75"
            >
              {copied ? 'Copied to clipboard' : 'Copy paragraph'}
            </button>
          </div>
          <span role="status" aria-live="polite" className="sr-only">
            {copied ? 'Draft paragraph copied to clipboard.' : ''}
          </span>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{draft}</p>
        </section>

        {/* Step Controls */}
        <div className="flex items-center justify-between gap-4 border-t border-[var(--rule)] pt-6">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onSelectIndex(activeIndex - 1)}
            className="rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--rule-strong)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            &larr; Previous
          </button>

          {activeIndex < PIP_ACTIVITIES.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(activeIndex + 1)}
              className="rounded-[3px] bg-[var(--action-bg)] px-5 py-2 text-sm font-medium text-[var(--action-fg)] transition hover:bg-[var(--action-bg-hover)]"
            >
              Next Activity &rarr;
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="rounded-[3px] bg-[var(--action-bg)] px-5 py-2 text-sm font-medium text-[var(--action-fg)] transition hover:bg-[var(--action-bg-hover)]"
            >
              Review Full Draft &amp; Benefits &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
