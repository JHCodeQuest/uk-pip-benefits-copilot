import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { ActivityWizard } from './components/ActivityWizard';
import { EligibilityStep } from './components/EligibilityStep';
import { SummaryExport } from './components/SummaryExport';
import { useTheme } from './hooks/useTheme';
import { calculateScores, createDefaultSession } from './engine/pipEngine';
import type { ActivityResponse, AssessmentSession } from './types/pip';

const STORAGE_KEY = 'uk-pip-benefits-copilot:v1';
const FEEDBACK_URL =
  'https://github.com/JHCodeQuest/uk-pip-benefits-copilot/issues/new?title=Feedback%3A%20&body=Please%20describe%20your%20suggestion%20or%20issue%20(please%20do%20not%20include%20personal%20medical%20details).';

type Tab = 'eligibility' | 'activities' | 'summary';

function loadSession(): AssessmentSession {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSession();
    const parsed = JSON.parse(raw) as AssessmentSession;
    if (parsed && typeof parsed === 'object' && parsed.responses) {
      return parsed;
    }
  } catch {
    // ignore corrupted local storage
  }
  return createDefaultSession();
}

export function App() {
  const [session, setSession] = useState<AssessmentSession>(loadSession);
  const [tab, setTab] = useState<Tab>('eligibility');
  const [activeActivityIndex, setActiveActivityIndex] = useState(0);
  const { preference, setPreference } = useTheme();
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [preference]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...session, updatedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [session]);

  const scores = calculateScores(session.responses);
  const completedCount = Object.values(session.responses).filter(
    (r) => r.selectedDescriptorId,
  ).length;

  const handleUpdateResponse = (activityId: string, response: ActivityResponse) => {
    setSession((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [activityId]: response,
      },
    }));
  };

  const handleWipeData = () => {
    if (
      !window.confirm(
        'Clear all saved PIP answers from this browser? This cannot be undone unless you saved a backup file.',
      )
    ) {
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setSession(createDefaultSession());
    setActiveActivityIndex(0);
    setTab('eligibility');
  };

  const toggleTheme = () => {
    setPreference(isDark ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[3px] focus:bg-[var(--action-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--action-fg)]"
      >
        Skip to main content
      </a>

      {/* Masthead */}
      <header className="no-print border-b border-[var(--rule)] bg-[var(--paper)]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-[var(--rule-strong)] py-5">
            <div className="flex items-baseline gap-3">
              <button
                type="button"
                onClick={() => setTab('eligibility')}
                className="font-serif text-xl font-medium tracking-tight text-[var(--ink)] sm:text-2xl"
              >
                UK PIP &amp; Benefits Co-Pilot
              </button>
              <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
                Private browser workbench
              </span>
            </div>

            <div className="flex items-center gap-5 text-xs">
              <span className="hidden font-mono tabular-nums text-[var(--ink-secondary)] md:inline">
                Daily Living <strong className="font-medium text-[var(--ink)]">{scores.dailyLiving.points}</strong>
                {' · '}
                Mobility <strong className="font-medium text-[var(--ink)]">{scores.mobility.points}</strong>
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? 'Light' : 'Dark'}</span>
              </button>

              <a
                href={FEEDBACK_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[var(--ink-secondary)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
              >
                Feedback ↗
              </a>

              <button
                type="button"
                onClick={handleWipeData}
                className="text-[var(--ink-muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
              >
                Clear data
              </button>
            </div>
          </div>

          {/* Section Navigation */}
          <nav className="-mb-px flex gap-8 overflow-x-auto" aria-label="Sections">
            {[
              { id: 'eligibility', label: 'Eligibility & Setup' },
              { id: 'activities', label: `12 PIP Activities (${completedCount}/12)` },
              { id: 'summary', label: 'Draft, Evidence & Benefits' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setTab(item.id as Tab)}
                  className={`whitespace-nowrap border-b-2 py-3 text-sm transition ${
                    active
                      ? 'border-[var(--rule-strong)] font-medium text-[var(--ink)]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-5 py-10 focus:outline-none sm:px-8 sm:py-12">
        {tab === 'eligibility' && (
          <EligibilityStep
            session={session}
            onChangeMode={(mode) => setSession((prev) => ({ ...prev, mode }))}
            onChangeEligibility={(patch) =>
              setSession((prev) => ({
                ...prev,
                eligibility: { ...prev.eligibility, ...patch },
              }))
            }
            onChangeConditionSummary={(conditionSummary) =>
              setSession((prev) => ({ ...prev, conditionSummary }))
            }
            onContinue={() => setTab('activities')}
          />
        )}

        {tab === 'activities' && (
          <ActivityWizard
            mode={session.mode}
            responses={session.responses}
            activeIndex={activeActivityIndex}
            onSelectIndex={setActiveActivityIndex}
            onUpdateResponse={handleUpdateResponse}
            onFinish={() => setTab('summary')}
          />
        )}

        {tab === 'summary' && (
          <SummaryExport
            session={session}
            onEditActivity={(idx) => {
              setActiveActivityIndex(idx);
              setTab('activities');
            }}
            onImportSession={(imported) => setSession(imported)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print mt-16 border-t border-[var(--rule)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-8 text-xs leading-relaxed text-[var(--ink-secondary)] sm:px-8 md:flex-row md:items-baseline md:justify-between">
          <p className="max-w-xl">
            Independent drafting aid — not formal legal or welfare advice, and not affiliated with
            DWP or Social Security Scotland. Everything you type stays solely in this browser.
          </p>
          <div className="flex flex-wrap gap-5 text-[var(--ink)]">
            <a
              href="https://www.citizensadvice.org.uk/benefits/sick-or-disabled-people-and-carers/pip/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:opacity-75"
            >
              Citizens Advice
            </a>
            <a
              href="https://www.turn2us.org.uk/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:opacity-75"
            >
              Turn2us
            </a>
            <a
              href="https://www.scope.org.uk/advice-and-support/personal-independence-payment-pip"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:opacity-75"
            >
              Scope UK
            </a>
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:opacity-75"
            >
              Send feedback (GitHub) ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
