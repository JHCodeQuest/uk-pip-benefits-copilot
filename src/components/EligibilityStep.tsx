import { AlertTriangle, ArrowRight, Check, Info, Lock } from 'lucide-react';
import type { AssessmentSession, ClaimMode, EligibilityState } from '../types/pip';

interface EligibilityStepProps {
  session: AssessmentSession;
  onChangeMode: (mode: ClaimMode) => void;
  onChangeEligibility: (patch: Partial<EligibilityState>) => void;
  onChangeConditionSummary: (value: string) => void;
  onContinue: () => void;
}

const MODES: { id: ClaimMode; code: string; title: string; subtitle: string }[] = [
  {
    id: 'new',
    code: 'PIP2',
    title: 'New Claim',
    subtitle: 'Structure answers for your first "How Your Disability Affects You" form.',
  },
  {
    id: 'renewal',
    code: 'AR1',
    title: 'Review / Renewal',
    subtitle: 'Document current daily living and mobility impact for an award review.',
  },
  {
    id: 'reconsideration',
    code: 'MR',
    title: 'Mandatory Reconsideration',
    subtitle: 'Challenge a decision by mapping lived facts directly to DWP descriptors.',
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
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Editorial Header — No gradients, no boxed hero cliché */}
      <section className="border-b border-[var(--border-hairline)] pb-8">
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent-text)]">
          <Lock className="h-3.5 w-3.5" />
          <span>ZERO-SERVER PRIVACY &middot; SAVED ONLY IN THIS BROWSER</span>
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Prepare a clear, DWP-ready PIP2 draft.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          DWP assesses Personal Independence Payment against 12 legal descriptors and four
          reliability rules—not your diagnosis label. Step through plain-English prompts to
          translate your good days and bad days into structured, factual wording.
        </p>
      </section>

      {/* Step 1: Claim Mode */}
      <section className="grid gap-6 border-b border-[var(--border-hairline)] pb-8 md:grid-cols-[240px_1fr]">
        <div>
          <p className="font-mono text-xs text-[var(--text-muted)]">STEP 01</p>
          <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
            Claim stage
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Tailors phrasing and your supporting evidence checklist.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {MODES.map((m) => {
            const active = session.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMode(m.id)}
                className={`group flex flex-col justify-between rounded-lg border p-4 text-left transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                      {m.code}
                    </span>
                    {active && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white dark:text-slate-950">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                    {m.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {m.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: UK Eligibility Check */}
      <section className="grid gap-6 border-b border-[var(--border-hairline)] pb-8 md:grid-cols-[240px_1fr]">
        <div>
          <p className="font-mono text-xs text-[var(--text-muted)]">STEP 02</p>
          <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
            UK eligibility triage
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Ensures we signpost Attendance Allowance or DLA if PIP isn&apos;t the right route.
          </p>
        </div>

        <div className="space-y-5">
          <div>
            <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              Age bracket
            </span>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {[
                { id: 'under_16', label: 'Under 16' },
                { id: 'working_age', label: '16 to State Pension age' },
                { id: 'state_pension', label: 'State Pension age+' },
              ].map((opt) => {
                const active = eligibility.ageGroup === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeEligibility({
                        ageGroup: opt.id as EligibilityState['ageGroup'],
                      })
                    }
                    className={`rounded-md border px-3 py-2 text-xs font-medium transition sm:text-sm ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white dark:text-slate-950'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {eligibility.ageGroup === 'state_pension' && (
              <div className="mt-3 flex gap-3 border-l-2 border-amber-500 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">
                    New claims at State Pension age usually use Attendance Allowance.
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    You can still use this workbench to structure your daily living notes, then check{' '}
                    <a
                      href="https://www.gov.uk/attendance-allowance"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[var(--accent-text)] underline"
                    >
                      GOV.UK Attendance Allowance
                    </a>
                    .
                  </p>
                </div>
              </div>
            )}

            {eligibility.ageGroup === 'under_16' && (
              <div className="mt-3 flex gap-3 border-l-2 border-amber-500 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">
                    Children under 16 claim Disability Living Allowance (DLA).
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    See{' '}
                    <a
                      href="https://www.gov.uk/disability-living-allowance-children"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[var(--accent-text)] underline"
                    >
                      GOV.UK DLA for children
                    </a>{' '}
                    (or Child Disability Payment in Scotland).
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <label className="flex cursor-pointer items-start gap-3 p-3.5 transition hover:bg-[var(--bg-hover)]">
              <input
                type="checkbox"
                checked={eligibility.threeMonthsHistory}
                onChange={(e) => onChangeEligibility({ threeMonthsHistory: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
              />
              <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="block text-sm font-medium text-[var(--text-primary)]">
                  3-month history
                </strong>
                Difficulties have lasted at least 3 months (not required under End of Life Special Rules).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 p-3.5 transition hover:bg-[var(--bg-hover)]">
              <input
                type="checkbox"
                checked={eligibility.nineMonthsExpected}
                onChange={(e) => onChangeEligibility({ nineMonthsExpected: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
              />
              <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="block text-sm font-medium text-[var(--text-primary)]">
                  9-month expectation
                </strong>
                Difficulties are expected to continue for at least the next 9 months.
              </span>
            </label>
          </div>

          {(!eligibility.threeMonthsHistory || !eligibility.nineMonthsExpected) && (
            <div className="flex gap-3 border-l-2 border-sky-500 bg-sky-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <p>
                Standard PIP claims require the 3-month past + 9-month future qualifying period. If a
                clinician has said you may have 12 months or less to live, fast-track{' '}
                <a
                  href="https://www.gov.uk/pip/how-to-claim"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[var(--accent-text)] underline"
                >
                  Special Rules for End of Life
                </a>{' '}
                waive this requirement.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Step 3: Condition Context */}
      <section className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div>
          <p className="font-mono text-xs text-[var(--text-muted)]">STEP 03</p>
          <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
            Condition summary
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Optional context included at the top of your printed or exported draft.
          </p>
        </div>

        <div className="space-y-4">
          <textarea
            id="condition-summary"
            rows={3}
            value={session.conditionSummary}
            onChange={(e) => onChangeConditionSummary(e.target.value)}
            placeholder="e.g. Fibromyalgia (diagnosed 2022), severe anxiety, and chronic knee osteoarthritis causing daily pain, fatigue, and brain fog."
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="font-mono text-xs text-[var(--text-muted)]">
              Auto-saved locally &middot; 12 activities ahead
            </span>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] dark:text-slate-950"
            >
              Continue to PIP Activities
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
