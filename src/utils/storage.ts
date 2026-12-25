import { frameworkData } from '../data/frameworkData';
import type {
  AssessmentState,
  RiskAssessmentInput,
  YesNoAnswer,
} from '../types/riskFramework';

export const ASSESSMENT_STORAGE_KEY = 'dct_ai_risk_advisor_state_v1';
const CURRENT_SCHEMA_VERSION = 1;

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createEmptyAssessmentState(): AssessmentState {
  const intakeAnswers: Record<string, YesNoAnswer> = {};
  for (const q of frameworkData.intakeQuestions) {
    intakeAnswers[q.id] = '';
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdatedAt: new Date().toISOString(),
    isSampleLoaded: false,
    metadata: {
      useCaseName: '',
      aiSystemType: '',
      productOwner: '',
      businessUnit: '',
      assessor: '',
      assessmentDate: getTodayIsoDate(),
      reviewCycle: 'Quarterly',
    },
    intakeAnswers,
    riskAssessments: {},
    customContextRisks: [],
    actionTracker: [],
  };
}

export function createSampleAssessmentState(): AssessmentState {
  const sample = frameworkData.sampleUseCase;
  const riskAssessments: Record<string, RiskAssessmentInput> = {};

  for (const [riskId, entry] of Object.entries(sample.riskAssessments)) {
    riskAssessments[riskId] = {
      likelihood: entry.likelihood ?? null,
      impact: entry.impact ?? null,
      controlsApplied: entry.controlsApplied ?? '',
      controlEffectiveness: entry.controlEffectiveness ?? '',
      implementationStatus: entry.implementationStatus ?? '',
      treatmentOption: entry.treatmentOption ?? '',
      riskOwner: entry.riskOwner ?? '',
      targetDate: entry.targetDate ?? '',
      notes: entry.notes ?? '',
    };
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdatedAt: new Date().toISOString(),
    isSampleLoaded: true,
    metadata: { ...sample.metadata },
    intakeAnswers: { ...sample.intakeAnswers },
    riskAssessments,
    customContextRisks: [],
    actionTracker: sample.actionTracker.map((item) => ({ ...item })),
  };
}

export function loadAssessmentState(): AssessmentState {
  if (typeof window === 'undefined') {
    return createEmptyAssessmentState();
  }
  try {
    const raw = window.localStorage.getItem(ASSESSMENT_STORAGE_KEY);
    if (!raw) {
      return createEmptyAssessmentState();
    }
    const parsed = JSON.parse(raw) as Partial<AssessmentState>;
    const base = createEmptyAssessmentState();
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdatedAt: parsed.lastUpdatedAt ?? base.lastUpdatedAt,
      isSampleLoaded: Boolean(parsed.isSampleLoaded),
      metadata: {
        ...base.metadata,
        ...(parsed.metadata ?? {}),
      },
      intakeAnswers: {
        ...base.intakeAnswers,
        ...(parsed.intakeAnswers ?? {}),
      },
      riskAssessments: parsed.riskAssessments ?? {},
      customContextRisks: Array.isArray(parsed.customContextRisks)
        ? parsed.customContextRisks
        : [],
      actionTracker: Array.isArray(parsed.actionTracker)
        ? parsed.actionTracker
        : [],
    };
  } catch {
    return createEmptyAssessmentState();
  }
}

export function saveAssessmentState(state: AssessmentState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ASSESSMENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
