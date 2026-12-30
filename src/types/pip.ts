export type ClaimMode = 'new' | 'renewal' | 'reconsideration';

export type PipComponent = 'daily_living' | 'mobility';

export type AwardTier = 'none' | 'standard' | 'enhanced';

export interface EligibilityState {
  ageGroup: 'under_16' | 'working_age' | 'state_pension';
  ukResident: boolean;
  threeMonthsHistory: boolean;
  nineMonthsExpected: boolean;
  terminalIllnessSpecialRules: boolean;
}

export interface ReliabilityFlags {
  unsafe: boolean;
  notAcceptableStandard: boolean;
  cannotRepeat: boolean;
  takesTooLong: boolean;
}

export interface PipDescriptor {
  id: string;
  letter: string;
  text: string;
  plainEnglish: string;
  points: number;
}

export interface PipActivity {
  id: string;
  number: number;
  pip2Question: string;
  component: PipComponent;
  title: string;
  plainEnglishSummary: string;
  dwpFocusTip: string;
  exampleAids: string[];
  descriptors: PipDescriptor[];
}

export interface ActivityResponse {
  activityId: string;
  selectedDescriptorId: string;
  overHalfDays: boolean;
  reliability: ReliabilityFlags;
  frequencyNote: string;
  badDayNote: string;
  aidsUsed: string;
  helpNeeded: string;
}

export interface AssessmentSession {
  version: number;
  updatedAt: string;
  mode: ClaimMode;
  conditionSummary: string;
  eligibility: EligibilityState;
  responses: Record<string, ActivityResponse>;
}

export interface ComponentScore {
  points: number;
  tier: AwardTier;
  answeredCount: number;
  totalActivities: number;
}

export interface EvidenceItem {
  id: string;
  title: string;
  reason: string;
  priority: 'essential' | 'recommended';
}

export interface RelatedBenefit {
  id: string;
  name: string;
  summary: string;
  whyRelevant: string;
  url: string;
}
