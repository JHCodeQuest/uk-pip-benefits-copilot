import { PIP_ACTIVITIES } from '../data/pipActivities';
import type {
  ActivityResponse,
  AssessmentSession,
  AwardTier,
  ClaimMode,
  ComponentScore,
  EvidenceItem,
  PipActivity,
  RelatedBenefit,
  ReliabilityFlags,
} from '../types/pip';

export const EMPTY_RELIABILITY: ReliabilityFlags = {
  unsafe: false,
  notAcceptableStandard: false,
  cannotRepeat: false,
  takesTooLong: false,
};

export function createDefaultSession(): AssessmentSession {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    mode: 'new',
    conditionSummary: '',
    eligibility: {
      ageGroup: 'working_age',
      ukResident: true,
      threeMonthsHistory: true,
      nineMonthsExpected: true,
      terminalIllnessSpecialRules: false,
    },
    responses: {},
  };
}

export function getAwardTier(points: number): AwardTier {
  if (points >= 12) return 'enhanced';
  if (points >= 8) return 'standard';
  return 'none';
}

export function hasReliabilityIssue(flags: ReliabilityFlags): boolean {
  return (
    flags.unsafe ||
    flags.notAcceptableStandard ||
    flags.cannotRepeat ||
    flags.takesTooLong
  );
}

export function calculateScores(
  responses: Record<string, ActivityResponse>,
): { dailyLiving: ComponentScore; mobility: ComponentScore } {
  let dailyPoints = 0;
  let dailyAnswered = 0;
  let mobilityPoints = 0;
  let mobilityAnswered = 0;

  for (const activity of PIP_ACTIVITIES) {
    const response = responses[activity.id];
    const isDaily = activity.component === 'daily_living';
    if (!response || !response.selectedDescriptorId) continue;

    if (isDaily) dailyAnswered += 1;
    else mobilityAnswered += 1;

    const descriptor = activity.descriptors.find(
      (d) => d.id === response.selectedDescriptorId,
    );
    if (!descriptor) continue;

    // Under PIP rules, a descriptor only scores if it applies on >50% of days
    const effectivePoints = response.overHalfDays ? descriptor.points : 0;
    if (isDaily) dailyPoints += effectivePoints;
    else mobilityPoints += effectivePoints;
  }

  return {
    dailyLiving: {
      points: dailyPoints,
      tier: getAwardTier(dailyPoints),
      answeredCount: dailyAnswered,
      totalActivities: PIP_ACTIVITIES.filter((a) => a.component === 'daily_living').length,
    },
    mobility: {
      points: mobilityPoints,
      tier: getAwardTier(mobilityPoints),
      answeredCount: mobilityAnswered,
      totalActivities: PIP_ACTIVITIES.filter((a) => a.component === 'mobility').length,
    },
  };
}

export function generateActivityDraft(
  activity: PipActivity,
  response: ActivityResponse | undefined,
  mode: ClaimMode,
): string {
  if (!response || !response.selectedDescriptorId) {
    return 'Not yet completed.';
  }

  const descriptor = activity.descriptors.find(
    (d) => d.id === response.selectedDescriptorId,
  );
  if (!descriptor) return 'Not yet completed.';

  const parts: string[] = [];

  if (descriptor.points === 0 && !hasReliabilityIssue(response.reliability)) {
    parts.push(
      `For ${activity.title.toLowerCase()}, I can usually manage without aids or assistance from another person.`,
    );
  } else {
    const frequencyText = response.frequencyNote.trim()
      ? response.frequencyNote.trim()
      : response.overHalfDays
        ? 'on more than 50% of days'
        : 'on some days (fewer than 50% of days)';

    const modePrefix =
      mode === 'reconsideration'
        ? `Regarding ${activity.title.toLowerCase()}, I believe descriptor ${descriptor.id.toUpperCase()} applies (${descriptor.points} points) because `
        : `For ${activity.title.toLowerCase()}, `;

    parts.push(
      `${modePrefix}this affects me ${frequencyText}: ${descriptor.plainEnglish.replace(/^I /, 'I ')}`,
    );
  }

  const reliabilityLabels: string[] = [];
  if (response.reliability.unsafe) reliabilityLabels.push('safely (risk of harm or injury)');
  if (response.reliability.notAcceptableStandard)
    reliabilityLabels.push('to an acceptable standard');
  if (response.reliability.cannotRepeat)
    reliabilityLabels.push('repeatedly as often as needed across the day');
  if (response.reliability.takesTooLong)
    reliabilityLabels.push('within a reasonable time period (takes more than twice as long)');

  if (reliabilityLabels.length > 0) {
    parts.push(
      `Under the PIP reliability criteria, I cannot consistently carry out this activity ${reliabilityLabels.join(', ')}.`,
    );
  }

  const ensureSentence = (text: string) =>
    /[.!?]$/.test(text) ? text : `${text}.`;

  if (response.aidsUsed.trim()) {
    parts.push(`Aids or appliances I use: ${ensureSentence(response.aidsUsed.trim())}`);
  }

  if (response.helpNeeded.trim()) {
    parts.push(`Help, prompting, or supervision I need: ${ensureSentence(response.helpNeeded.trim())}`);
  }

  if (response.badDayNote.trim()) {
    parts.push(`What happens on bad days / typical impact: ${ensureSentence(response.badDayNote.trim())}`);
  }

  return parts.join(' ');
}

export function getEvidenceChecklist(session: AssessmentSession): EvidenceItem[] {
  const items: EvidenceItem[] = [
    {
      id: 'gp-summary',
      title: 'GP Patient Summary & Repeat Prescription List',
      reason: 'Confirms diagnosed conditions, medications, and dosages (free via the NHS App or GP reception).',
      priority: 'essential',
    },
    {
      id: 'symptom-diary',
      title: '1–2 Week Good Day / Bad Day Diary',
      reason: 'Shows how often difficulties happen (supporting the >50% of days rule) and how long tasks take.',
      priority: 'essential',
    },
  ];

  if (session.mode === 'reconsideration') {
    items.unshift({
      id: 'pa4-report',
      title: 'Copy of your DWP Assessment Report (PA4 / PA3) & Decision Letter',
      reason: 'Essential for a Mandatory Reconsideration so you can challenge specific inaccuracies line by line.',
      priority: 'essential',
    });
  }

  const responses = session.responses;
  const hasAnyHelp = Object.values(responses).some((r) => r.helpNeeded.trim().length > 0);
  if (hasAnyHelp) {
    items.push({
      id: 'carer-statement',
      title: 'Signed Statement from a Partner, Carer, or Family Member',
      reason: 'Real-world examples of prompting, supervision, or physical help carry real weight with DWP.',
      priority: 'recommended',
    });
  }

  const mobilityScored =
    (responses['moving-around']?.selectedDescriptorId &&
      responses['moving-around'].selectedDescriptorId !== '12a') ||
    (responses['planning-following-journeys']?.selectedDescriptorId &&
      responses['planning-following-journeys'].selectedDescriptorId !== '11a');

  if (mobilityScored) {
    items.push({
      id: 'mobility-evidence',
      title: 'Physiotherapy, Occupational Therapy, or Specialist Clinic Letters',
      reason: 'Supports walking distance limits, balance/falls risk, or navigation/psychological distress outdoors.',
      priority: 'recommended',
    });
  }

  const mentalHealthScored =
    (responses['engaging-face-to-face']?.selectedDescriptorId &&
      responses['engaging-face-to-face'].selectedDescriptorId !== '9a') ||
    (responses['planning-following-journeys']?.selectedDescriptorId &&
      responses['planning-following-journeys'].selectedDescriptorId !== '11a');

  if (mentalHealthScored) {
    items.push({
      id: 'mh-letters',
      title: 'Mental Health Team, Talking Therapies (IAPT), or Crisis Plan Letters',
      reason: 'Documents psychological distress, anxiety, shutdowns, or cognitive support needs.',
      priority: 'recommended',
    });
  }

  return items;
}

export function getRelatedBenefits(
  session: AssessmentSession,
  scores: { dailyLiving: ComponentScore; mobility: ComponentScore },
): RelatedBenefit[] {
  const benefits: RelatedBenefit[] = [];

  if (session.eligibility.ageGroup === 'state_pension') {
    benefits.push({
      id: 'attendance-allowance',
      name: 'Attendance Allowance',
      summary: 'For people over State Pension age who need help with personal care or supervision.',
      whyRelevant: 'You selected State Pension age — new claims are usually for Attendance Allowance rather than PIP.',
      url: 'https://www.gov.uk/attendance-allowance',
    });
  }

  if (scores.dailyLiving.tier !== 'none') {
    benefits.push({
      id: 'carers-allowance',
      name: "Carer's Allowance",
      summary: 'Weekly support for someone who cares for you at least 35 hours a week.',
      whyRelevant: 'Your indicative Daily Living score qualifies a regular carer to check eligibility.',
      url: 'https://www.gov.uk/carers-allowance',
    });
  }

  const movingId = session.responses['moving-around']?.selectedDescriptorId;
  const journeyId = session.responses['planning-following-journeys']?.selectedDescriptorId;
  const qualifiesBlueBadge =
    scores.mobility.points >= 8 ||
    movingId === '12c' ||
    movingId === '12d' ||
    movingId === '12e' ||
    movingId === '12f' ||
    journeyId === '11e';

  if (qualifiesBlueBadge) {
    benefits.push({
      id: 'blue-badge',
      name: 'Blue Badge (Accessible Parking)',
      summary: 'Allows parking closer to destinations for people with physical or hidden disabilities.',
      whyRelevant: 'Scoring 8+ in Moving Around or 10 points in Going Out (descriptor 11e) can automatically qualify in England/Wales/Scotland.',
      url: 'https://www.gov.uk/apply-blue-badge',
    });
  }

  if (scores.dailyLiving.tier !== 'none' || scores.mobility.tier !== 'none') {
    benefits.push({
      id: 'disabled-railcard',
      name: 'Disabled Persons Railcard & Free Bus Pass',
      summary: '1/3 off rail fares (plus a companion) and free off-peak local bus travel via your council.',
      whyRelevant: 'Receiving any PIP award generally unlocks both travel concessions.',
      url: 'https://www.gov.uk/apply-for-disabled-bus-pass',
    });
  }

  benefits.push(
    {
      id: 'council-tax-reduction',
      name: 'Council Tax Reduction / Disability Band Reduction',
      summary: 'Potential discount on your Council Tax bill based on income or disability adaptations.',
      whyRelevant: 'Worth checking with your local council regardless of PIP outcome.',
      url: 'https://www.gov.uk/apply-council-tax-reduction',
    },
    {
      id: 'access-to-work',
      name: 'Access to Work Grant',
      summary: 'Funding for workplace adjustments, assistive tech, coaching, or accessible travel to work.',
      whyRelevant: 'Available if you are in work, self-employed, or starting a job—you do not need PIP to apply.',
      url: 'https://www.gov.uk/access-to-work',
    },
  );

  return benefits;
}

export function generateFullMarkdownExport(session: AssessmentSession): string {
  const scores = calculateScores(session.responses);
  const evidence = getEvidenceChecklist(session);
  const modeLabel =
    session.mode === 'new'
      ? 'New PIP Claim (PIP2 Draft)'
      : session.mode === 'renewal'
        ? 'PIP Review / Renewal Draft'
        : 'PIP Mandatory Reconsideration Draft';

  const lines: string[] = [
    `# ${modeLabel}`,
    `Generated: ${new Date().toLocaleDateString('en-GB')}`,
    '',
    '> **Disclaimer:** This is a personal preparation draft, not official legal or welfare advice. Review every statement so it accurately reflects your lived experience before submitting to DWP.',
    '',
    '## Indicative Points Summary',
    `- **Daily Living:** ${scores.dailyLiving.points} points (${scores.dailyLiving.tier.toUpperCase()}) — 8–11 Standard, 12+ Enhanced`,
    `- **Mobility:** ${scores.mobility.points} points (${scores.mobility.tier.toUpperCase()}) — 8–11 Standard, 12+ Enhanced`,
    '',
  ];

  if (session.conditionSummary.trim()) {
    lines.push('## Conditions & Overview', session.conditionSummary.trim(), '');
  }

  lines.push('## PIP2 Draft Responses by Activity', '');

  for (const activity of PIP_ACTIVITIES) {
    const response = session.responses[activity.id];
    const descriptor = activity.descriptors.find(
      (d) => d.id === response?.selectedDescriptorId,
    );
    const pts = response?.overHalfDays && descriptor ? descriptor.points : 0;

    lines.push(`### ${activity.pip2Question} (${pts} pts indicative)`);
    if (descriptor) {
      lines.push(`- **Matched descriptor (${descriptor.id.toUpperCase()}):** ${descriptor.text}`);
    }
    lines.push('', generateActivityDraft(activity, response, session.mode), '');
  }

  lines.push('## Supporting Evidence Checklist', '');
  for (const item of evidence) {
    lines.push(`- [ ] **${item.title}** (${item.priority}): ${item.reason}`);
  }

  return lines.join('\n');
}
