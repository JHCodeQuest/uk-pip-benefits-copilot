import { useEffect, useState } from 'react';
import { Monitor, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { ActivityWizard } from './components/ActivityWizard';
import { EligibilityStep } from './components/EligibilityStep';
import { SummaryExport } from './components/SummaryExport';
import { useTheme, type ThemePreference } from './hooks/useTheme';
import { calculateScores, createDefaultSession } from './engine/pipEngine';
import type { ActivityResponse, AssessmentSession } from './types/pip';

const STORAGE_KEY = 'uk-pip-benefits-copilot:v1';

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

const THEME_OPTIONS: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light theme', icon: Sun },
  { id: 'dark', label: 'Dark theme', icon: Moon },
  { id: 'system', label: 'System theme', icon: Monitor },
];

export function App() {
  const [session, setSession] = useState<AssessmentSession>(loadSession);
  const [tab, setTab] = useState<Tab>('eligibility');
  const [activeActivityIndex, setActiveActivityIndex] = useState(0);
  const { preference, setPreference } = useTheme();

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
        'Wipe all saved PIP answers from this browser? This cannot be undone unless you saved a backup file.',
      )
    ) {
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setSession(createDefaultSession());
    setActiveActivityIndex(0);
    setTab('eligibility');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-150">
      {/* Top Bar — Quiet Chrome */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--accent-text)]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  UK PIP Co-Pilot
                </span>
                <span className="hidden rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] sm:inline-block">
                  LOCAL-ONLY
                </span>
              </div>
              <p className="hidden text-xs text-[var(--text-muted)] md:block">
                DWP PIP2 drafting workbench &amp; UK benefits guide
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Tabular Score Readout */}
            <div
              className="flex items-center gap-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs tabular-nums"
              title="Indicative points (8+ Standard, 12+ Enhanced)"
            >
              <span className="text-[var(--text-secondary)]">
                DL{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {String(scores.dailyLiving.points).padStart(2, '0')}
                </strong>
              </span>
              <span className="text-[var(--border-strong)]">/</span>
              <span className="text-[var(--text-secondary)]">
                MOB{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {String(scores.mobility.points).padStart(2, '0')}
                </strong>
              </span>
            </div>

            {/* Segmented Theme Switcher */}
            <div
              role="group"
              aria-label="Theme"
              className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.label}
                    aria-pressed={active}
                    title={opt.label}
                    onClick={() => setPreference(opt.id)}
                    className={`rounded-[5px] p-1.5 transition ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs ring-1 ring-[var(--border-hairline)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleWipeData}
              title="Wipe all saved answers from this browser"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-red-400/50 hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wipe</span>
            </button>
          </div>
        </div>

        {/* Underline Step Navigation (Linear / Stripe style) */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label="Workspace steps">
            {[
              { id: 'eligibility', num: '01', label: 'Eligibility & Mode' },
              {
                id: 'activities',
                num: '02',
                label: 'PIP Activities',
                meta: `${completedCount}/12`,
              },
              { id: 'summary', num: '03', label: 'Draft, Evidence & Benefits' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as Tab)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 py-2.5 text-xs font-medium transition sm:text-sm ${
                    active
                      ? 'border-[var(--accent)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                  {item.meta && (
                    <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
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

      {/* Minimal Civic Footer */}
      <footer className="no-print mt-12 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs leading-relaxed text-[var(--text-secondary)] sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl">
            <strong className="font-semibold text-[var(--text-primary)]">Independent drafting aid.</strong>{' '}
            Not formal legal or welfare advice, and not affiliated with DWP or Social Security Scotland.
            All answers remain in your browser.
          </p>
          <div className="flex flex-wrap items-center gap-4 font-medium text-[var(--accent-text)]">
            <a
              href="https://www.citizensadvice.org.uk/benefits/sick-or-disabled-people-and-carers/pip/"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Citizens Advice
            </a>
            <a
              href="https://www.turn2us.org.uk/"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Turn2us
            </a>
            <a
              href="https://www.scope.org.uk/advice-and-support/personal-independence-payment-pip"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Scope UK
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
