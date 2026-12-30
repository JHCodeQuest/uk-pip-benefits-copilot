import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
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
    desc: 'Left exhausted, in severe pain, or task is left incomplete/poorly done.',
  },
  {
    key: 'cannotRepeat',
    title: 'Cannot repeat as often as needed',
    desc: 'Doing it once wipes you out so you cannot do it again later in the day.',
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
    <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
      {/* Activity Sidebar */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-6 lg:self-start">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">12 PIP Activities</h2>
          <span className="text-xs font-medium text-slate-500">
            {Object.values(responses).filter((r) => r.selectedDescriptorId).length}/12 done
          </span>
        </div>

        <div className="space-y-4">
          {(['daily_living', 'mobility'] as const).map((comp) => (
            <div key={comp}>
              <p className="mb-1.5 px-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {comp === 'daily_living' ? 'Daily Living (1–10)' : 'Mobility (11–12)'}
              </p>
              <nav className="space-y-1">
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
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                        isActive
                          ? 'bg-[#0F4C5C] font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {isDone ? (
                          <CheckCircle2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-teal-200' : 'text-teal-700'
                            }`}
                          />
                        ) : (
                          <span
                            className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                              isActive
                                ? 'border-white/50 text-white'
                                : 'border-slate-300 text-slate-500'
                            }`}
                          >
                            {item.number}
                          </span>
                        )}
                        <span className="truncate">{item.title}</span>
                      </span>
                      {isDone && (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : pts > 0
                                ? 'bg-teal-50 text-teal-900'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {pts}pt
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

      {/* Active Activity Card */}
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {activity.pip2Question}
            </span>
            <span className="text-xs font-medium text-slate-500">
              Activity {activity.number} of {PIP_ACTIVITIES.length}
            </span>
          </div>

          <h2 className="mt-3 text-2xl font-bold text-slate-900">{activity.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {activity.plainEnglishSummary}
          </p>

          <div className="mt-4 flex gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
            <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <p>
              <strong>What DWP looks for:</strong> {activity.dwpFocusTip}
            </p>
          </div>

          {/* Descriptor Selection */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Choose the option that best matches your reality on most days
            </h3>
            <div className="mt-3 space-y-2.5">
              {activity.descriptors.map((desc) => {
                const selected = current.selectedDescriptorId === desc.id;
                return (
                  <button
                    key={desc.id}
                    type="button"
                    onClick={() => patch({ selectedDescriptorId: desc.id })}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selected
                        ? 'border-[#0F4C5C] bg-teal-50/70 ring-2 ring-[#0F4C5C]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {desc.plainEnglish}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Official descriptor ({desc.id.toUpperCase()}): {desc.text}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          selected
                            ? 'bg-[#0F4C5C] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {desc.points} {desc.points === 1 ? 'pt' : 'pts'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* >50% of days toggle */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={current.overHalfDays}
                onChange={(e) => patch({ overHalfDays: e.target.checked })}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F4C5C]"
              />
              <span className="text-sm text-slate-700">
                <strong className="block text-slate-900">
                  This affects me on more than 50% of days
                </strong>
                Under PIP rules, a descriptor normally scores points only if it applies on more
                than half of days over a 12-month period.
              </span>
            </label>
          </div>

          {/* Reliability Criteria */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Reliability Check (Regulation 4(2A))
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Tick any that apply when you attempt this activity. If you cannot do it reliably,
              DWP must treat you as unable to do it.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {RELIABILITY_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                    current.reliability[item.key]
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={current.reliability[item.key]}
                    onChange={() => toggleReliability(item.key)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 accent-amber-600"
                  />
                  <span className="text-xs text-slate-600">
                    <strong className="block text-sm text-slate-900">{item.title}</strong>
                    {item.desc}
                  </span>
                </label>
              ))}
            </div>

            {reliabilityTriggeredOnZero && (
              <div className="mt-3 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <p>
                  <strong>Important reliability tip:</strong> You selected a 0-point option, but
                  you ticked a reliability barrier above. Under PIP law, if you cannot do a task
                  safely, to an acceptable standard, repeatedly, and in a reasonable time, you
                  should consider selecting a higher descriptor that reflects the help or aids
                  you genuinely need.
                </p>
              </div>
            )}
          </div>

          {/* Plain-English Detail Inputs */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-800">
                How often does this happen?
              </label>
              <input
                type="text"
                value={current.frequencyNote}
                onChange={(e) => patch({ frequencyNote: e.target.value })}
                placeholder="e.g. 5–6 days a week, or every day"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800">
                Aids or appliances you use
              </label>
              <input
                type="text"
                value={current.aidsUsed}
                onChange={(e) => patch({ aidsUsed: e.target.value })}
                placeholder="e.g. Perching stool, grab rail"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activity.exampleAids.map((aid) => (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => appendAid(aid)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                  >
                    + {aid}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-800">
                Help, prompting, or supervision from another person
              </label>
              <input
                type="text"
                value={current.helpNeeded}
                onChange={(e) => patch({ helpNeeded: e.target.value })}
                placeholder="e.g. My partner reminds me to eat, checks the hob is off, or helps steady me."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-800">
                What happens on a bad day? (Give concrete examples)
              </label>
              <textarea
                rows={3}
                value={current.badDayNote}
                onChange={(e) => patch({ badDayNote: e.target.value })}
                placeholder="e.g. Last week I burned my hand because my grip gave way lifting a saucepan, and afterwards I had to lie down for 2 hours."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live Draft Preview */}
        <div className="rounded-2xl border border-teal-900/15 bg-teal-50/50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-teal-950">
              Live PIP2 Draft Preview — {activity.pip2Question}
            </h3>
            <button
              type="button"
              onClick={handleCopyDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-900/20 bg-white px-3 py-1.5 text-xs font-medium text-teal-950 hover:bg-teal-50"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy paragraph'}
            </button>
          </div>
          <p className="mt-3 rounded-xl border border-teal-900/10 bg-white p-4 text-sm leading-relaxed text-slate-800">
            {draft}
          </p>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onSelectIndex(activeIndex - 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          {activeIndex < PIP_ACTIVITIES.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(activeIndex + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b3a47]"
            >
              Next Activity
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b3a47]"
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
