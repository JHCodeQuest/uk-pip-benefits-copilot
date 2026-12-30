import { describe, expect, it } from 'vitest';
import { PIP_ACTIVITIES } from '../data/pipActivities';
import {
  calculateScores,
  createDefaultSession,
  EMPTY_RELIABILITY,
  generateActivityDraft,
  generateFullMarkdownExport,
  getAwardTier,
  getEvidenceChecklist,
  getRelatedBenefits,
} from './pipEngine';

describe('PIP Rules Engine', () => {
  it('contains all 12 official DWP PIP activities (10 Daily Living + 2 Mobility)', () => {
    expect(PIP_ACTIVITIES).toHaveLength(12);
    expect(PIP_ACTIVITIES.filter((a) => a.component === 'daily_living')).toHaveLength(10);
    expect(PIP_ACTIVITIES.filter((a) => a.component === 'mobility')).toHaveLength(2);
  });

  it('calculates DWP award tiers accurately', () => {
    expect(getAwardTier(0)).toBe('none');
    expect(getAwardTier(7)).toBe('none');
    expect(getAwardTier(8)).toBe('standard');
    expect(getAwardTier(11)).toBe('standard');
    expect(getAwardTier(12)).toBe('enhanced');
    expect(getAwardTier(24)).toBe('enhanced');
  });

  it('respects the >50% of days rule when scoring descriptors', () => {
    const scores = calculateScores({
      'preparing-food': {
        activityId: 'preparing-food',
        selectedDescriptorId: '1e', // 4 points
        overHalfDays: true,
        reliability: EMPTY_RELIABILITY,
        frequencyNote: '5 days a week',
        badDayNote: '',
        aidsUsed: '',
        helpNeeded: '',
      },
      'washing-bathing': {
        activityId: 'washing-bathing',
        selectedDescriptorId: '4f', // 4 points
        overHalfDays: false, // should NOT count towards >50% score
        reliability: EMPTY_RELIABILITY,
        frequencyNote: '1 day a week',
        badDayNote: '',
        aidsUsed: '',
        helpNeeded: '',
      },
      'moving-around': {
        activityId: 'moving-around',
        selectedDescriptorId: '12e', // 12 points
        overHalfDays: true,
        reliability: EMPTY_RELIABILITY,
        frequencyNote: 'Every day',
        badDayNote: '',
        aidsUsed: 'Walking stick',
        helpNeeded: '',
      },
    });

    expect(scores.dailyLiving.points).toBe(4);
    expect(scores.dailyLiving.tier).toBe('none');
    expect(scores.mobility.points).toBe(12);
    expect(scores.mobility.tier).toBe('enhanced');
  });

  it('generates factual PIP2 drafts incorporating reliability flags and user notes', () => {
    const activity = PIP_ACTIVITIES[0]; // Preparing food
    const draft = generateActivityDraft(
      activity,
      {
        activityId: activity.id,
        selectedDescriptorId: '1e',
        overHalfDays: true,
        reliability: {
          unsafe: true,
          notAcceptableStandard: false,
          cannotRepeat: true,
          takesTooLong: false,
        },
        frequencyNote: '5 to 6 days a week',
        badDayNote: 'I drop hot pans due to hand tremors',
        aidsUsed: 'Perching stool',
        helpNeeded: 'My partner chops vegetables and supervises the hob',
      },
      'new',
    );

    expect(draft).toContain('5 to 6 days a week');
    expect(draft).toContain('safely (risk of harm or injury)');
    expect(draft).toContain('repeatedly as often as needed');
    expect(draft).toContain('Perching stool');
    expect(draft).toContain('My partner chops vegetables');
    expect(draft).toContain('drop hot pans');
  });

  it('tailors evidence checklist and related UK benefits based on session', () => {
    const session = createDefaultSession();
    session.mode = 'reconsideration';
    session.eligibility.ageGroup = 'state_pension';
    session.responses['moving-around'] = {
      activityId: 'moving-around',
      selectedDescriptorId: '12d', // 10 points
      overHalfDays: true,
      reliability: EMPTY_RELIABILITY,
      frequencyNote: 'Daily',
      badDayNote: '',
      aidsUsed: 'Crutches',
      helpNeeded: 'Partner steadies me on steps',
    };

    const checklist = getEvidenceChecklist(session);
    expect(checklist.some((i) => i.id === 'pa4-report')).toBe(true);
    expect(checklist.some((i) => i.id === 'carer-statement')).toBe(true);
    expect(checklist.some((i) => i.id === 'mobility-evidence')).toBe(true);

    const scores = calculateScores(session.responses);
    const benefits = getRelatedBenefits(session, scores);
    expect(benefits.some((b) => b.id === 'attendance-allowance')).toBe(true);
    expect(benefits.some((b) => b.id === 'blue-badge')).toBe(true);

    const md = generateFullMarkdownExport(session);
    expect(md).toContain('PIP Mandatory Reconsideration Draft');
    expect(md).toContain('Q14 — Moving around (10 pts indicative)');
  });
});
