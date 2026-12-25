import type { ConfirmedTier, RiskRatingBand } from '../types/riskFramework';
import { evaluateAssessment } from './scoringEngine';
import { ASSESSMENT_STORAGE_KEY, loadAssessmentState } from './storage';

export interface RiskAdvisorSummarySnapshot {
  storageKey: string;
  hasSavedAssessment: boolean;
  isSampleLoaded: boolean;
  useCaseName: string;
  aiSystemType: string;
  confirmedTier: ConfirmedTier;
  provisionalTier: RiskRatingBand;
  scoredCount: number;
  applicableTotal: number;
  completenessPercent: number;
  extremeResidualCount: number;
  highResidualCount: number;
  openActionsCount: number;
  overdueActionsCount: number;
  lastUpdatedAt: string | null;
}

/**
 * Passive, read-only summary reader for the Unified Governance Home launcher card.
 * Never mutates localStorage or interferes with AI Value Advisor state.
 */
export function getRiskAdvisorSummarySnapshot(): RiskAdvisorSummarySnapshot {
  if (typeof window === 'undefined') {
    return {
      storageKey: ASSESSMENT_STORAGE_KEY,
      hasSavedAssessment: false,
      isSampleLoaded: false,
      useCaseName: '',
      aiSystemType: '',
      confirmedTier: 'Not assessed',
      provisionalTier: 'Low',
      scoredCount: 0,
      applicableTotal: 0,
      completenessPercent: 0,
      extremeResidualCount: 0,
      highResidualCount: 0,
      openActionsCount: 0,
      overdueActionsCount: 0,
      lastUpdatedAt: null,
    };
  }

  let hasRawEntry = false;
  try {
    hasRawEntry = window.localStorage.getItem(ASSESSMENT_STORAGE_KEY) !== null;
  } catch {
    hasRawEntry = false;
  }

  if (!hasRawEntry) {
    return {
      storageKey: ASSESSMENT_STORAGE_KEY,
      hasSavedAssessment: false,
      isSampleLoaded: false,
      useCaseName: '',
      aiSystemType: '',
      confirmedTier: 'Not assessed',
      provisionalTier: 'Low',
      scoredCount: 0,
      applicableTotal: 0,
      completenessPercent: 0,
      extremeResidualCount: 0,
      highResidualCount: 0,
      openActionsCount: 0,
      overdueActionsCount: 0,
      lastUpdatedAt: null,
    };
  }

  const state = loadAssessmentState();
  const evaluation = evaluateAssessment(state);
  const { dashboard, stage1 } = evaluation;

  return {
    storageKey: ASSESSMENT_STORAGE_KEY,
    hasSavedAssessment:
      Boolean(state.metadata.useCaseName.trim()) ||
      state.isSampleLoaded ||
      dashboard.scoredCount > 0 ||
      stage1.answeredCount > 0,
    isSampleLoaded: state.isSampleLoaded,
    useCaseName: state.metadata.useCaseName.trim(),
    aiSystemType: state.metadata.aiSystemType,
    confirmedTier: dashboard.confirmedTier,
    provisionalTier: stage1.provisionalTier,
    scoredCount: dashboard.scoredCount,
    applicableTotal: dashboard.applicableTotal,
    completenessPercent: dashboard.completenessPercent,
    extremeResidualCount: dashboard.residualBandCounts.Extreme,
    highResidualCount: dashboard.residualBandCounts.High,
    openActionsCount: dashboard.actionSummary.open,
    overdueActionsCount: dashboard.actionSummary.overdue,
    lastUpdatedAt: state.lastUpdatedAt,
  };
}
