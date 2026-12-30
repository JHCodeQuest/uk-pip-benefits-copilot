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
    title: 'New PIP claim (PIP2)',
    subtitle: 'Preparing answers for your first "How Your Disability Affects You" form.',
  },
  {
    id: 'renewal',
    title: 'Award review or renewal',
    subtitle: 'Documenting how your condition currently affects daily living and mobility.',
  },
  {
    id: 'reconsideration',
    title: 'Mandatory reconsideration',
    subtitle: 'Challenging a DWP decision by mapping lived facts directly to descriptors.',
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
    <div className="max-w-3xl space-y-12">
      {/* Editorial Intro */}
      <section className="space-y-4">
        <h1 className="font-serif text-3xl leading-tight font-medium tracking-tight text-[var(--ink)] sm:text-5xl">
          Prepare a clear PIP2 draft, in your own words.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
          Personal Independence Payment is assessed against twelve legal descriptors and four
          reliability rules, not your diagnosis label. Work through plain-English questions at your
          own pace to build a factual draft and supporting evidence checklist. Nothing you write
          leaves this device.
        </p>
      </section>

      {/* Section 1: Claim Stage */}
      <section className="border-t border-[var(--rule)] pt-8">
        <h2 id="claim-stage-heading" className="font-serif text-xl font-medium text-[var(--ink)]">
          1. What are you preparing for?
        </h2>
        <div
          role="radiogroup"
          aria-labelledby="claim-stage-heading"
          className="mt-4 divide-y divide-[var(--rule)] border-y border-[var(--rule)]"
        >
          {MODES.map((m) => {
            const active = session.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChangeMode(m.id)}
                className={`flex w-full items-start gap-4 px-2 py-4 text-left transition ${
                  active ? 'bg-[var(--wash)]' : 'hover:bg-[var(--wash)]/60'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-[var(--ink)]' : 'border-[var(--ink-muted)]'
                  }`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-[var(--ink)]" />}
                </span>
                <span>
                  <span className="block text-sm font-medium text-[var(--ink)]">{m.title}</span>
                  <span className="mt-0.5 block text-sm text-[var(--ink-secondary)]">
                    {m.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Quick UK Eligibility Check */}
      <section className="border-t border-[var(--rule)] pt-8">
        <h2 className="font-serif text-xl font-medium text-[var(--ink)]">
          2. Quick UK eligibility check
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Helps signpost Attendance Allowance or DLA if PIP is not the right benefit.
        </p>

        <div className="mt-5 space-y-6">
          <div>
            <p id="age-group-label" className="text-sm font-medium text-[var(--ink)]">Age group</p>
            <div role="group" aria-labelledby="age-group-label" className="mt-2.5 flex flex-wrap gap-2">
              {[
                { id: 'under_16', label: 'Under 16' },
                { id: 'working_age', label: '16 to State Pension age' },
                { id: 'state_pension', label: 'State Pension age or over' },
              ].map((opt) => {
                const active = eligibility.ageGroup === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeEligibility({
                        ageGroup: opt.id as EligibilityState['ageGroup'],
                      })
                    }
                    className={`rounded-[3px] border px-4 py-2 text-sm transition ${
                      active
                        ? 'border-[var(--action-bg)] bg-[var(--action-bg)] font-medium text-[var(--action-fg)]'
                        : 'border-[var(--control-border)] bg-[var(--sheet)] text-[var(--ink)] hover:border-[var(--rule-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {eligibility.ageGroup === 'state_pension' && (
              <div className="mt-4 border-l-2 border-[var(--warn)] bg-[var(--warn-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)]">
                <p className="font-medium">
                  New claims at State Pension age usually use Attendance Allowance.
                </p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  You can still use this workbench to organise your daily living notes, then review{' '}
                  <a
                    href="https://www.gov.uk/attendance-allowance"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--ink)] underline underline-offset-4"
                  >
                    Attendance Allowance on GOV.UK
                  </a>
                  .
                </p>
              </div>
            )}

            {eligibility.ageGroup === 'under_16' && (
              <div className="mt-4 border-l-2 border-[var(--warn)] bg-[var(--warn-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)]">
                <p className="font-medium">
                  Children under 16 claim Disability Living Allowance (DLA).
                </p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  Check{' '}
                  <a
                    href="https://www.gov.uk/disability-living-allowance-children"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--ink)] underline underline-offset-4"
                  >
                    DLA for children on GOV.UK
                  </a>{' '}
                  (or Child Disability Payment in Scotland).
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={eligibility.threeMonthsHistory}
                onChange={(e) => onChangeEligibility({ threeMonthsHistory: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[var(--ink)]"
              />
              <span className="text-sm text-[var(--ink-secondary)]">
                <strong className="font-medium text-[var(--ink)]">3-month history:</strong>{' '}
                Difficulties have lasted at least 3 months (not required under End of Life Special
                Rules).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={eligibility.nineMonthsExpected}
                onChange={(e) => onChangeEligibility({ nineMonthsExpected: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[var(--ink)]"
              />
              <span className="text-sm text-[var(--ink-secondary)]">
                <strong className="font-medium text-[var(--ink)]">9-month expectation:</strong>{' '}
                Difficulties are expected to continue for at least the next 9 months.
              </span>
            </label>
          </div>

          {(!eligibility.threeMonthsHistory || !eligibility.nineMonthsExpected) && (
            <div className="border-l-2 border-[var(--rule-strong)] bg-[var(--wash)] px-4 py-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Standard PIP claims require the 3-month past and 9-month future qualifying period. If
              a clinician has said you may have 12 months or less to live, fast-track{' '}
              <a
                href="https://www.gov.uk/pip/how-to-claim"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--ink)] underline underline-offset-4"
              >
                Special Rules for End of Life
              </a>{' '}
              waive this requirement.
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Condition Summary */}
      <section className="border-t border-[var(--rule)] pt-8">
        <label htmlFor="condition-summary" className="block font-serif text-xl font-medium text-[var(--ink)]">
          3. Brief overview of your health conditions{' '}
          <span className="font-sans text-sm font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Appears at the top of your exported draft to give clear context.
        </p>
        <textarea
          id="condition-summary"
          rows={3}
          value={session.conditionSummary}
          onChange={(e) => onChangeConditionSummary(e.target.value)}
          placeholder="e.g. Fibromyalgia (diagnosed 2022), severe anxiety, and chronic knee osteoarthritis causing daily pain, fatigue, and brain fog."
          className="mt-3 w-full rounded-[3px] border border-[var(--control-border)] bg-[var(--sheet)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--rule-strong)] focus:outline-none"
        />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-[var(--ink-muted)]">
            Saved automatically to this browser.
          </span>
          <button
            type="button"
            onClick={onContinue}
            className="rounded-[3px] bg-[var(--action-bg)] px-6 py-2.5 text-sm font-medium text-[var(--action-fg)] transition hover:bg-[var(--action-bg-hover)]"
          >
            Continue to 12 PIP Activities &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}
