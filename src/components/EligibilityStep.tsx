import { AlertTriangle, ArrowRight, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import type { AssessmentSession, ClaimMode, EligibilityState } from '../types/pip';

interface EligibilityStepProps {
  session: AssessmentSession;
  onChangeMode: (mode: ClaimMode) => void;
  onChangeEligibility: (patch: Partial<EligibilityState>) => void;
  onChangeConditionSummary: (value: string) => void;
  onContinue: () => void;
}

const MODES: { id: ClaimMode; title: string; subtitle: string }[] = [
  {
    id: 'new',
    title: 'New PIP Claim',
    subtitle: 'Preparing answers for your first "How Your Disability Affects You" (PIP2) form.',
  },
  {
    id: 'renewal',
    title: 'Review / Renewal',
    subtitle: 'Updating DWP on how your condition currently affects daily living and mobility.',
  },
  {
    id: 'reconsideration',
    title: 'Mandatory Reconsideration',
    subtitle: 'Challenging a PIP decision by mapping your lived experience directly to descriptors.',
  },
];

export function EligibilityStep({
  session,
  onChangeMode,
  onChangeEligibility,
  onChangeConditionSummary,
  onContinue,
}: EligibilityStepProps) {
  const { eligibility } = session;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-teal-900/15 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Private &bull; Runs locally in your browser
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Translate your daily reality into clear DWP PIP wording
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              DWP scores PIP against specific legal descriptors and reliability rules—not just
              your diagnosis. Answer plain-English questions at your own pace to build a clear,
              structured PIP2 draft and evidence checklist.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">1. What are you preparing for?</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {MODES.map((m) => {
            const active = session.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMode(m.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-[#0F4C5C] bg-teal-50/70 ring-2 ring-[#0F4C5C]/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{m.title}</span>
                  {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F4C5C]" />}
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{m.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">2. Quick UK eligibility check</h2>
        <p className="mt-1 text-sm text-slate-600">
          This helps signpost the right UK benefit if PIP isn&apos;t the best match.
        </p>

        <div className="mt-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-800">Age group</label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {[
                { id: 'under_16', label: 'Under 16' },
                { id: 'working_age', label: '16 to State Pension age' },
                { id: 'state_pension', label: 'State Pension age or over' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangeEligibility({
                      ageGroup: opt.id as EligibilityState['ageGroup'],
                    })
                  }
                  className={`rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
                    eligibility.ageGroup === opt.id
                      ? 'border-[#0F4C5C] bg-[#0F4C5C] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {eligibility.ageGroup === 'state_pension' && (
              <div className="mt-3 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">New claims over State Pension age usually use Attendance Allowance</p>
                  <p className="mt-1">
                    You can only make a new PIP claim if you&apos;re under State Pension age (unless you
                    already had PIP within the last 12 months). You can still use this tool to
                    organise your daily living notes, and check{' '}
                    <a
                      href="https://www.gov.uk/attendance-allowance"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                    >
                      Attendance Allowance on GOV.UK
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}

            {eligibility.ageGroup === 'under_16' && (
              <div className="mt-3 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Children under 16 claim Disability Living Allowance (DLA)</p>
                  <p className="mt-1">
                    For a child under 16 in England, Wales, or Northern Ireland, check{' '}
                    <a
                      href="https://www.gov.uk/disability-living-allowance-children"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                    >
                      DLA for children on GOV.UK
                    </a>{' '}
                    (or Child Disability Payment in Scotland).
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={eligibility.threeMonthsHistory}
                onChange={(e) => onChangeEligibility({ threeMonthsHistory: e.target.checked })}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F4C5C]"
              />
              <span className="text-sm text-slate-700">
                <strong className="block text-slate-900">3-month history</strong>
                Difficulties have lasted at least 3 months (not required under Special Rules).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={eligibility.nineMonthsExpected}
                onChange={(e) => onChangeEligibility({ nineMonthsExpected: e.target.checked })}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F4C5C]"
              />
              <span className="text-sm text-slate-700">
                <strong className="block text-slate-900">9-month expectation</strong>
                Difficulties are expected to continue for at least the next 9 months.
              </span>
            </label>
          </div>

          {(!eligibility.threeMonthsHistory || !eligibility.nineMonthsExpected) && (
            <div className="flex gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
              <p>
                Normally PIP requires the 3-month past + 9-month future qualifying period. If a
                clinician has said you may have 12 months or less to live, you can apply fast-track
                under{' '}
                <a
                  href="https://www.gov.uk/pip/how-to-claim"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  Special Rules for End of Life
                </a>{' '}
                without the waiting period.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <label htmlFor="condition-summary" className="block text-lg font-semibold text-slate-900">
          3. Brief overview of your health conditions or disabilities{' '}
          <span className="text-sm font-normal text-slate-500">(optional)</span>
        </label>
        <p className="mt-1 text-sm text-slate-600">
          This appears at the top of your exported draft so your answers have clear context.
        </p>
        <textarea
          id="condition-summary"
          rows={3}
          value={session.conditionSummary}
          onChange={(e) => onChangeConditionSummary(e.target.value)}
          placeholder="e.g. Fibromyalgia (diagnosed 2022), severe anxiety, and chronic knee osteoarthritis causing daily pain, fatigue, and brain fog."
          className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Your progress saves automatically to this browser only. You can pause anytime.
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0b3a47]"
          >
            Start the 12 PIP Activities
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
