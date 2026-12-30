import { useEffect, useState } from 'react';
import { Shield, Trash2 } from 'lucide-react';
import { ActivityWizard } from './components/ActivityWizard';
import { EligibilityStep } from './components/EligibilityStep';
import { SummaryExport } from './components/SummaryExport';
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

export function App() {
  const [session, setSession] = useState<AssessmentSession>(loadSession);
  const [tab, setTab] = useState<Tab>('eligibility');
  const [activeActivityIndex, setActiveActivityIndex] = useState(0);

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
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
      {/* Header */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F4C5C] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-slate-900">
                UK PIP &amp; Benefits Co-Pilot
              </p>
              <p className="text-xs text-slate-500">Local-first drafting aid &bull; No data sent to servers</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 sm:flex">
              <span>Daily Living: {scores.dailyLiving.points}pt</span>
              <span className="text-slate-300">|</span>
              <span>Mobility: {scores.mobility.points}pt</span>
            </div>
            <button
              type="button"
              onClick={handleWipeData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Wipe data
            </button>
          </div>
        </div>

        {/* Step Navigation */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="flex gap-2 overflow-x-auto pb-3" aria-label="Steps">
            {[
              { id: 'eligibility', label: '1. Eligibility & Mode' },
              { id: 'activities', label: '2. 12 PIP Activities' },
              { id: 'summary', label: '3. Draft, Evidence & Benefits' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as Tab)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-[#0F4C5C] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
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

      {/* Footer / Legal Disclaimer */}
      <footer className="no-print mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs leading-relaxed text-slate-500 sm:px-6">
          <p>
            <strong>Important disclaimer:</strong> UK PIP &amp; Benefits Co-Pilot is a free,
            independent drafting and educational tool—not official legal or welfare advice, and
            not affiliated with the DWP. Only the DWP (or Social Security Scotland for Adult
            Disability Payment) decides eligibility and awards.
          </p>
          <p className="mt-2">
            Free, confidential UK advice:{' '}
            <a
              href="https://www.citizensadvice.org.uk/benefits/sick-or-disabled-people-and-carers/pip/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#0F4C5C] underline"
            >
              Citizens Advice PIP Guide
            </a>{' '}
            &bull;{' '}
            <a
              href="https://www.turn2us.org.uk/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#0F4C5C] underline"
            >
              Turn2us
            </a>{' '}
            &bull;{' '}
            <a
              href="https://www.scope.org.uk/advice-and-support/personal-independence-payment-pip"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#0F4C5C] underline"
            >
              Scope UK
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
export default App;
