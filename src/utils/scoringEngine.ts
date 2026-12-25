import { frameworkData } from '../data/frameworkData';
import type {
  ActionPriority,
  ActionTrackerItem,
  AssessmentState,
  CategorySummary,
  ConfirmedTier,
  ControlEffectiveness,
  CustomContextRisk,
  DashboardSummary,
  DctRiskFrameworkData,
  EvaluatedRisk,
  FullAssessmentEvaluation,
  HeatMapCell,
  ImplementationStatus,
  QuestionBankItem,
  RiskAssessmentInput,
  RiskLibraryItem,
  RiskRatingBand,
  Stage1Evaluation,
  TierAlignmentStatus,
  YesNoAnswer,
} from '../types/riskFramework';

const EMPTY_BAND_COUNTS = (): Record<RiskRatingBand, number> => ({
  Extreme: 0,
  High: 0,
  Medium: 0,
  Low: 0,
});

const TIER_RANK: Record<RiskRatingBand, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Extreme: 4,
};

export const DEFAULT_RISK_ASSESSMENT_INPUT: RiskAssessmentInput = {
  likelihood: null,
  impact: null,
  controlsApplied: '',
  controlEffectiveness: '',
  implementationStatus: '',
  treatmentOption: '',
  riskOwner: '',
  targetDate: '',
  notes: '',
};

/**
 * Maps a numeric risk score (0-25) to its DCT-ERM-PY-001 rating band
 * strictly from scoringRules.stage2Scoring.ratingBands.
 */
export function getRatingBand(
  score: number,
  data: DctRiskFrameworkData = frameworkData
): RiskRatingBand {
  const bands = data.scoringRules.stage2Scoring.ratingBands;
  for (const band of bands) {
    if (score >= band.min && score <= band.max) {
      return band.band;
    }
  }
  if (score > 25) return 'Extreme';
  return 'Low';
}

/**
 * Looks up the deterministic Residual Reduction Factor from
 * scoringRules.stage2Scoring.residualReductionFactors.
 */
export function getResidualReductionFactor(
  implementationStatus: ImplementationStatus,
  controlEffectiveness: ControlEffectiveness,
  data: DctRiskFrameworkData = frameworkData
): number {
  if (!implementationStatus || implementationStatus === 'None') {
    return 1.0;
  }

  const table = data.scoringRules.stage2Scoring.residualReductionFactors;
  const statusRow = table[implementationStatus];
  if (!statusRow) {
    return 1.0;
  }

  if (implementationStatus === 'Planned') {
    return controlEffectiveness ? statusRow[controlEffectiveness] : statusRow.Low;
  }

  if (!controlEffectiveness) {
    return 1.0;
  }

  return statusRow[controlEffectiveness] ?? 1.0;
}

/**
 * Computes Stage 2 Inherent Score = Likelihood * Impact.
 * Returns null if either likelihood or impact is not an integer in 1..5.
 */
export function calculateInherentScore(
  likelihood: number | null | undefined,
  impact: number | null | undefined
): number | null {
  if (
    typeof likelihood !== 'number' ||
    typeof impact !== 'number' ||
    !Number.isFinite(likelihood) ||
    !Number.isFinite(impact) ||
    likelihood < 1 ||
    likelihood > 5 ||
    impact < 1 ||
    impact > 5
  ) {
    return null;
  }
  return Math.round(likelihood) * Math.round(impact);
}

/**
 * Computes Stage 2 Residual Score = Math.max(1, Math.round(inherentScore * reductionFactor)).
 */
export function calculateResidualScore(
  inherentScore: number | null,
  reductionFactor: number
): number | null {
  if (inherentScore === null) return null;
  return Math.max(1, Math.round(inherentScore * reductionFactor));
}

/**
 * Maps a Residual Rating Band to an Action Priority using scoringRules.stage2Scoring.priorityMapping.
 */
export function getPriorityForRating(
  rating: RiskRatingBand | null,
  data: DctRiskFrameworkData = frameworkData
): ActionPriority | null {
  if (!rating) return null;
  return data.scoringRules.stage2Scoring.priorityMapping[rating];
}

/**
 * Expands the 11 Stage 1 intake answers into the set of active trigger codes (out of 16).
 */
export function expandIntakeTriggers(
  intakeAnswers: Record<string, YesNoAnswer>,
  data: DctRiskFrameworkData = frameworkData
): {
  activeTriggers: string[];
  allPossibleTriggers: string[];
  weightedScore: number;
  maxPossibleScore: number;
  answeredCount: number;
  yesCount: number;
  noCount: number;
} {
  const activeSet = new Set<string>();
  const allSet = new Set<string>();
  let weightedScore = 0;
  let maxPossibleScore = 0;
  let answeredCount = 0;
  let yesCount = 0;
  let noCount = 0;

  for (const q of data.intakeQuestions) {
    maxPossibleScore += q.weight;
    for (const token of q.triggers) {
      allSet.add(token);
    }

    const answer = intakeAnswers[q.id];
    if (answer === 'Yes') {
      answeredCount += 1;
      yesCount += 1;
      weightedScore += q.weight;
      for (const token of q.triggers) {
        activeSet.add(token);
      }
    } else if (answer === 'No') {
      answeredCount += 1;
      noCount += 1;
    }
  }

  return {
    activeTriggers: Array.from(activeSet),
    allPossibleTriggers: Array.from(allSet),
    weightedScore,
    maxPossibleScore,
    answeredCount,
    yesCount,
    noCount,
  };
}

/**
 * Evaluates whether a Risk Library item is applicable given the active Stage 1 trigger set.
 */
export function evaluateLibraryRiskApplicability(
  risk: RiskLibraryItem,
  activeTriggerSet: ReadonlySet<string>
): { applicable: boolean; matchedTriggers: string[] } {
  if (risk.trigger === 'ALWAYS') {
    return { applicable: true, matchedTriggers: ['ALWAYS'] };
  }
  const matched = risk.triggerTokens.filter((token) => activeTriggerSet.has(token));
  return {
    applicable: matched.length > 0,
    matchedTriggers: matched,
  };
}

/**
 * Evaluates Stage 1 Intake Screening deterministically:
 * - 11 answers -> 16 trigger codes
 * - Weighted score calculation
 * - Activated library risk count
 * - Provisional Tier overrides (IS-02 & IS-04)
 * - Score thresholds (>= 13 High, 6-12 Medium, <= 5 Low)
 * - > 18 activated library risks backstop forcing Low -> Medium
 * - Governance Routing Directive lookup
 */
export function evaluateStage1(
  intakeAnswers: Record<string, YesNoAnswer>,
  data: DctRiskFrameworkData = frameworkData
): Stage1Evaluation {
  const {
    activeTriggers,
    allPossibleTriggers,
    weightedScore,
    maxPossibleScore,
    answeredCount,
    yesCount,
    noCount,
  } = expandIntakeTriggers(intakeAnswers, data);

  const activeSet = new Set(activeTriggers);
  let activatedLibraryRisks = 0;
  for (const risk of data.riskLibrary) {
    if (evaluateLibraryRiskApplicability(risk, activeSet).applicable) {
      activatedLibraryRisks += 1;
    }
  }

  const is02Yes = intakeAnswers['DCT-SA-DA-IS-02'] === 'Yes';
  const is04Yes = intakeAnswers['DCT-SA-DA-IS-04'] === 'Yes';
  const { highMin, mediumMin } = data.scoringRules.stage1ProvisionalTier.scoreThresholds;

  const nonOverrideMaxScore = data.intakeQuestions.reduce((sum, q) => {
    if (q.id === 'DCT-SA-DA-IS-02' || q.id === 'DCT-SA-DA-IS-04') {
      return sum;
    }
    return sum + q.weight;
  }, 0);

  let provisionalTier: RiskRatingBand;
  let overrideApplied: 'extreme' | 'high' | 'none' = 'none';
  let backstopApplied = false;
  let flagTitle: string | null = null;
  let tierRationale: string;

  if (is02Yes && is04Yes) {
    provisionalTier = 'Extreme';
    overrideApplied = 'extreme';
    flagTitle =
      'Dual Override — Special-Category Data + Autonomous Consequential Decisions';
    tierRationale =
      'Both DCT-SA-DA-IS-02 (Special-category/high-sensitivity data) and DCT-SA-DA-IS-04 (Autonomous consequential decisions) are answered Yes, mandating Extreme tier classification.';
  } else if (is02Yes || is04Yes) {
    provisionalTier = 'High';
    overrideApplied = 'high';
    flagTitle = is02Yes
      ? 'Mandatory Override — DCT-SA-DA-IS-02 (Special-Category Data)'
      : 'Mandatory Override — DCT-SA-DA-IS-04 (Autonomous Consequential Decisions)';
    tierRationale = is02Yes
      ? 'DCT-SA-DA-IS-02 (special-category or high-sensitivity data) is answered Yes, mandating at least High tier governance review.'
      : 'DCT-SA-DA-IS-04 (autonomous consequential decisions) is answered Yes, mandating at least High tier governance review.';
  } else if (weightedScore >= highMin) {
    provisionalTier = 'High';
    tierRationale = `Weighted intake score (${weightedScore}) meets the High tier threshold (>= ${highMin}).`;
  } else if (weightedScore >= mediumMin) {
    provisionalTier = 'Medium';
    tierRationale = `Weighted intake score (${weightedScore}) falls in the Medium tier band (${mediumMin}-${highMin - 1}).`;
  } else if (activatedLibraryRisks > 18) {
    provisionalTier = 'Medium';
    backstopApplied = true;
    flagTitle = 'Backstop Triggered — > 18 Activated Library Risks';
    tierRationale = `Weighted score (${weightedScore}) is within Low range, but ${activatedLibraryRisks} library risks (> 18) are activated, elevating Provisional Tier to Medium.`;
  } else {
    provisionalTier = 'Low';
    tierRationale = `Weighted intake score (${weightedScore}) is <= 5 with ${activatedLibraryRisks} activated library risks (<= 18).`;
  }

  const governanceDirective =
    data.scoringRules.stage1ProvisionalTier.governanceDirectives[provisionalTier];

  return {
    answeredCount,
    totalQuestions: data.intakeQuestions.length,
    isComplete: answeredCount === data.intakeQuestions.length,
    yesCount,
    noCount,
    weightedScore,
    maxPossibleScore,
    nonOverrideMaxScore,
    activeTriggers,
    allPossibleTriggers,
    activatedLibraryRisks,
    totalLibraryRisks: data.riskLibrary.length,
    provisionalTier,
    overrideApplied,
    backstopApplied,
    flagTitle,
    tierRationale,
    governanceDirective,
  };
}

/**
 * Loads the 6 AI-System-Type specific risks from questionBank and assigns them
 * sequential Stage 2 IDs DCT-SA-DA-RR-068 through DCT-SA-DA-RR-073.
 */
export function getQuestionBankRisksForSystemType(
  aiSystemType: string,
  data: DctRiskFrameworkData = frameworkData
): Array<{ riskId: string; item: QuestionBankItem }> {
  if (!aiSystemType) return [];
  const matching = data.questionBank.filter(
    (entry) => entry.aiSystemType === aiSystemType
  );
  return matching.slice(0, 6).map((item, idx) => ({
    riskId: `DCT-SA-DA-RR-${String(68 + idx).padStart(3, '0')}`,
    item,
  }));
}

/**
 * Deterministically maps a residual score back onto a 5x5 (likelihood, impact)
 * coordinate that preserves the exact residual rating band and does not exceed
 * the inherent (likelihood, impact) pair.
 */
export function deriveResidualCoordinates(
  inherentLikelihood: number | null,
  inherentImpact: number | null,
  residualScore: number | null,
  data: DctRiskFrameworkData = frameworkData
): { residualLikelihood: number | null; residualImpact: number | null } {
  if (
    inherentLikelihood === null ||
    inherentImpact === null ||
    residualScore === null
  ) {
    return { residualLikelihood: null, residualImpact: null };
  }

  const targetBand = getRatingBand(residualScore, data);
  let bestL = 1;
  let bestI = 1;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let l = 1; l <= inherentLikelihood; l += 1) {
    for (let i = 1; i <= inherentImpact; i += 1) {
      const product = l * i;
      const cellBand = getRatingBand(product, data);
      const bandPenalty = cellBand === targetBand ? 0 : 100;
      const scoreDiff = Math.abs(product - residualScore);
      // Controls typically reduce likelihood first before impact
      const impactShiftPenalty = Math.abs(inherentImpact - i) * 0.15;
      const distance = bandPenalty + scoreDiff + impactShiftPenalty;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestL = l;
        bestI = i;
      }
    }
  }

  return { residualLikelihood: bestL, residualImpact: bestI };
}

function evaluateSingleRisk(
  base: {
    riskId: string;
    source: EvaluatedRisk['source'];
    bankId?: string;
    dctTrustControlId: string;
    category: string;
    ermCategory: EvaluatedRisk['ermCategory'];
    riskName: string;
    riskDescription: string;
    stage: string;
    assessmentQuestion: string;
    trigger: string;
    triggerTokens: string[];
    matchedTriggers: string[];
    nistAiRmfRef: string;
    suggestedControls: string[];
    applicable: boolean;
  },
  rawInput: RiskAssessmentInput | undefined,
  data: DctRiskFrameworkData
): EvaluatedRisk {
  const assessment: RiskAssessmentInput = {
    ...DEFAULT_RISK_ASSESSMENT_INPUT,
    ...(rawInput ?? {}),
  };

  const inherentScore = calculateInherentScore(
    assessment.likelihood,
    assessment.impact
  );
  const isScored = inherentScore !== null;
  const inherentRating =
    inherentScore !== null ? getRatingBand(inherentScore, data) : null;
  const reductionFactor = getResidualReductionFactor(
    assessment.implementationStatus,
    assessment.controlEffectiveness,
    data
  );
  const residualScore = calculateResidualScore(inherentScore, reductionFactor);
  const residualRating =
    residualScore !== null ? getRatingBand(residualScore, data) : null;
  const priority = getPriorityForRating(residualRating, data);
  const { residualLikelihood, residualImpact } = deriveResidualCoordinates(
    isScored ? assessment.likelihood : null,
    isScored ? assessment.impact : null,
    residualScore,
    data
  );

  return {
    ...base,
    assessment,
    isScored,
    inherentScore,
    inherentRating,
    reductionFactor,
    residualScore,
    residualRating,
    priority,
    residualLikelihood,
    residualImpact,
  };
}

/**
 * Evaluates Confirmed Tier roll-up (never averaged away):
 * - 0 scored applicable risks -> 'Not assessed'
 * - >= 1 Extreme residual risk -> 'Extreme' (deployment blocked)
 * - >= 3 High residual risks -> 'High'
 * - 1-2 High residual risks OR >= 3 Medium residual risks -> 'Medium'
 * - Otherwise -> 'Low'
 */
export function calculateConfirmedTier(
  scoredApplicableCount: number,
  residualBandCounts: Record<RiskRatingBand, number>
): ConfirmedTier {
  if (scoredApplicableCount === 0) {
    return 'Not assessed';
  }
  if (residualBandCounts.Extreme >= 1) {
    return 'Extreme';
  }
  if (residualBandCounts.High >= 3) {
    return 'High';
  }
  if (residualBandCounts.High >= 1 || residualBandCounts.Medium >= 3) {
    return 'Medium';
  }
  return 'Low';
}

/**
 * Checks alignment between Stage 1 Provisional Tier and Stage 2 Confirmed Tier.
 */
export function evaluateTierAlignment(
  provisionalTier: RiskRatingBand,
  confirmedTier: ConfirmedTier
): { status: TierAlignmentStatus; description: string } {
  if (confirmedTier === 'Not assessed') {
    return {
      status: 'Pending',
      description: 'Complete Stage 2 risk scoring to confirm the governance tier.',
    };
  }
  if (confirmedTier === provisionalTier) {
    return {
      status: 'Aligned',
      description: `Confirmed Tier (${confirmedTier}) aligns with Stage 1 Provisional Tier (${provisionalTier}).`,
    };
  }
  if (TIER_RANK[confirmedTier] > TIER_RANK[provisionalTier]) {
    return {
      status: 'Escalated',
      description: `Stage 2 scoring elevated Confirmed Tier to ${confirmedTier} (above Provisional ${provisionalTier}).`,
    };
  }
  return {
    status: 'De-escalated',
    description: `Documented controls reduced Confirmed Tier to ${confirmedTier} (below Provisional ${provisionalTier}).`,
  };
}

/**
 * Aggregates scored applicable risks into a 5x5 matrix ordered from Likelihood 5 down to 1,
 * and Impact 1 across to 5.
 */
export function buildHeatMapMatrix(
  applicableRisks: EvaluatedRisk[],
  data: DctRiskFrameworkData = frameworkData
): HeatMapCell[][] {
  const matrix: HeatMapCell[][] = [];

  for (let likelihood = 5; likelihood >= 1; likelihood -= 1) {
    const row: HeatMapCell[] = [];
    for (let impact = 1; impact <= 5; impact += 1) {
      const score = likelihood * impact;
      row.push({
        likelihood,
        impact,
        score,
        band: getRatingBand(score, data),
        inherentRisks: [],
        residualRisks: [],
      });
    }
    matrix.push(row);
  }

  for (const risk of applicableRisks) {
    if (!risk.isScored) continue;
    const inhL = risk.assessment.likelihood;
    const inhI = risk.assessment.impact;
    if (inhL !== null && inhI !== null) {
      const rowIdx = 5 - inhL;
      const colIdx = inhI - 1;
      if (matrix[rowIdx]?.[colIdx]) {
        matrix[rowIdx][colIdx].inherentRisks.push(risk);
      }
    }

    if (risk.residualLikelihood !== null && risk.residualImpact !== null) {
      const rowIdx = 5 - risk.residualLikelihood;
      const colIdx = risk.residualImpact - 1;
      if (matrix[rowIdx]?.[colIdx]) {
        matrix[rowIdx][colIdx].residualRisks.push(risk);
      }
    }
  }

  return matrix;
}

function buildCategorySummaries(
  applicableRisks: EvaluatedRisk[],
  keyFn: (risk: EvaluatedRisk) => string,
  orderedKeys?: string[]
): CategorySummary[] {
  const map = new Map<string, CategorySummary>();

  if (orderedKeys) {
    for (const key of orderedKeys) {
      map.set(key, {
        name: key,
        applicableCount: 0,
        scoredCount: 0,
        inherentCounts: EMPTY_BAND_COUNTS(),
        residualCounts: EMPTY_BAND_COUNTS(),
        maxResidualScore: 0,
      });
    }
  }

  for (const risk of applicableRisks) {
    const key = keyFn(risk);
    if (!map.has(key)) {
      map.set(key, {
        name: key,
        applicableCount: 0,
        scoredCount: 0,
        inherentCounts: EMPTY_BAND_COUNTS(),
        residualCounts: EMPTY_BAND_COUNTS(),
        maxResidualScore: 0,
      });
    }
    const bucket = map.get(key)!;
    bucket.applicableCount += 1;
    if (risk.isScored && risk.inherentRating && risk.residualRating && risk.residualScore !== null) {
      bucket.scoredCount += 1;
      bucket.inherentCounts[risk.inherentRating] += 1;
      bucket.residualCounts[risk.residualRating] += 1;
      if (risk.residualScore > bucket.maxResidualScore) {
        bucket.maxResidualScore = risk.residualScore;
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Generates the next available custom context risk ID (starting at DCT-SA-DA-RR-074).
 */
export function getNextCustomRiskId(customRisks: CustomContextRisk[]): string {
  let maxNum = 73;
  for (const r of customRisks) {
    const match = r.riskId.match(/DCT-SA-DA-RR-(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `DCT-SA-DA-RR-${String(maxNum + 1).padStart(3, '0')}`;
}

/**
 * Generates the next sequential Action Tracker ID (A-001, A-002, ...).
 */
export function getNextActionId(actions: ActionTrackerItem[]): string {
  let maxNum = 0;
  for (const item of actions) {
    const match = item.actionId.match(/^A-(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `A-${String(maxNum + 1).padStart(3, '0')}`;
}

/**
 * Extracts the trailing numeric Risk ID for deterministic Excel-style tie-breaking
 * (ResidualScore * 1000 - rowNumber).
 */
export function parseRiskIdNumber(riskId: string): number {
  const match = riskId.match(/(\d+)$/);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

/**
 * Returns local calendar date in YYYY-MM-DD format for deterministic overdue comparisons.
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Determines whether a mitigation action is overdue:
 * status !== 'Completed' and targetDate < today (or explicit 'Overdue' status).
 */
export function isActionOverdue(
  action: Pick<ActionTrackerItem, 'status' | 'targetDate'>,
  todayIso: string = getTodayIsoDate()
): boolean {
  if (action.status === 'Completed') return false;
  if (action.status === 'Overdue') return true;
  if (!action.targetDate) return false;
  return action.targetDate < todayIso;
}

/**
 * Master deterministic evaluation entrypoint for the entire AI Risk Advisor assessment.
 */
export function evaluateAssessment(
  state: AssessmentState,
  data: DctRiskFrameworkData = frameworkData,
  todayIso: string = getTodayIsoDate()
): FullAssessmentEvaluation {
  const stage1 = evaluateStage1(state.intakeAnswers, data);
  const activeSet = new Set(stage1.activeTriggers);

  const libraryRisks: EvaluatedRisk[] = data.riskLibrary.map((item) => {
    const { applicable, matchedTriggers } = evaluateLibraryRiskApplicability(
      item,
      activeSet
    );
    return evaluateSingleRisk(
      {
        riskId: item.riskId,
        source: 'library',
        dctTrustControlId: item.dctTrustControlId,
        category: item.category,
        ermCategory: item.ermCategory,
        riskName: item.riskName,
        riskDescription: item.riskDescription,
        stage: item.stage,
        assessmentQuestion: item.assessmentQuestion,
        trigger: item.trigger,
        triggerTokens: item.triggerTokens,
        matchedTriggers,
        nistAiRmfRef: item.nistAiRmfRef,
        suggestedControls: item.suggestedControls,
        applicable,
      },
      state.riskAssessments[item.riskId],
      data
    );
  });

  const qbEntries = getQuestionBankRisksForSystemType(
    state.metadata.aiSystemType,
    data
  );
  const questionBankRisks: EvaluatedRisk[] = qbEntries.map(({ riskId, item }) =>
    evaluateSingleRisk(
      {
        riskId,
        source: 'questionBank',
        bankId: item.bankId,
        dctTrustControlId: item.dctTrustControlId,
        category: item.category,
        ermCategory: item.ermCategory,
        riskName: item.riskName,
        riskDescription: item.riskDescription,
        stage: item.stage,
        assessmentQuestion: item.assessmentQuestion,
        trigger: `TYPE: ${item.aiSystemType}`,
        triggerTokens: [],
        matchedTriggers: [item.aiSystemType],
        nistAiRmfRef: item.nistAiRmfRef,
        suggestedControls: item.suggestedControls,
        applicable: true,
      },
      state.riskAssessments[riskId],
      data
    )
  );

  const customRisks: EvaluatedRisk[] = state.customContextRisks.map((item) =>
    evaluateSingleRisk(
      {
        riskId: item.riskId,
        source: 'custom',
        dctTrustControlId: item.dctTrustControlId,
        category: item.category,
        ermCategory: item.ermCategory,
        riskName: item.riskName,
        riskDescription: item.riskDescription,
        stage: item.stage,
        assessmentQuestion: item.assessmentQuestion,
        trigger: 'CUSTOM',
        triggerTokens: [],
        matchedTriggers: ['Custom Context Risk'],
        nistAiRmfRef: item.nistAiRmfRef,
        suggestedControls: item.suggestedControls,
        applicable: true,
      },
      state.riskAssessments[item.riskId],
      data
    )
  );

  const allRisks = [...libraryRisks, ...questionBankRisks, ...customRisks];
  const applicableRisks = allRisks.filter((r) => r.applicable);

  const inherentBandCounts = EMPTY_BAND_COUNTS();
  const residualBandCounts = EMPTY_BAND_COUNTS();
  let scoredCount = 0;
  let urgentRiskCount = 0;
  let inherentScoreSum = 0;
  let residualScoreSum = 0;
  let risksReducedCount = 0;

  for (const risk of applicableRisks) {
    if (
      risk.isScored &&
      risk.inherentRating &&
      risk.residualRating &&
      risk.inherentScore !== null &&
      risk.residualScore !== null
    ) {
      scoredCount += 1;
      inherentBandCounts[risk.inherentRating] += 1;
      residualBandCounts[risk.residualRating] += 1;
      inherentScoreSum += risk.inherentScore;
      residualScoreSum += risk.residualScore;
      if (risk.residualScore < risk.inherentScore) {
        risksReducedCount += 1;
      }
      if (risk.priority === 'Urgent') {
        urgentRiskCount += 1;
      }
    }
  }

  const avgInherentScore =
    scoredCount > 0 ? Number((inherentScoreSum / scoredCount).toFixed(1)) : 0;
  const avgResidualScore =
    scoredCount > 0 ? Number((residualScoreSum / scoredCount).toFixed(1)) : 0;
  const exposureReductionPercent =
    inherentScoreSum > 0
      ? Number(
          (((inherentScoreSum - residualScoreSum) / inherentScoreSum) * 100).toFixed(1)
        )
      : 0;

  const confirmedTier = calculateConfirmedTier(scoredCount, residualBandCounts);
  const confirmedTierRule =
    data.scoringRules.stage2Scoring.confirmedTierRollUp[confirmedTier];
  const alignment = evaluateTierAlignment(stage1.provisionalTier, confirmedTier);

  // Rank strictly by highest Residual Score with ties broken by lowest Risk ID number
  // (matching Excel's ResidualScore * 1000 - row tie-breaker)
  const top5ResidualRisks = applicableRisks
    .filter((r) => r.isScored && r.residualScore !== null)
    .sort((a, b) => {
      const resDiff = (b.residualScore ?? 0) - (a.residualScore ?? 0);
      if (resDiff !== 0) return resDiff;
      const numDiff = parseRiskIdNumber(a.riskId) - parseRiskIdNumber(b.riskId);
      if (numDiff !== 0) return numDiff;
      return a.riskId.localeCompare(b.riskId);
    })
    .slice(0, 5);

  const applicableTotal = applicableRisks.length;
  const unscoredCount = Math.max(0, applicableTotal - scoredCount);
  const completenessPercent =
    applicableTotal > 0
      ? Number(((scoredCount / applicableTotal) * 100).toFixed(1))
      : 0;

  const actions = state.actionTracker;
  const completedActions = actions.filter((a) => a.status === 'Completed').length;
  const overdueActions = actions.filter((a) => isActionOverdue(a, todayIso)).length;
  const actionSummary = {
    total: actions.length,
    urgent: actions.filter((a) => a.priority === 'Urgent').length,
    high: actions.filter((a) => a.priority === 'High').length,
    standard: actions.filter((a) => a.priority === 'Standard').length,
    open: actions.length - completedActions,
    completed: completedActions,
    inProgress: actions.filter((a) => a.status === 'In Progress').length,
    notStarted: actions.filter((a) => a.status === 'Not Started').length,
    overdue: overdueActions,
    blockedOrOverdue: actions.filter(
      (a) => a.status === 'Blocked' || isActionOverdue(a, todayIso)
    ).length,
    averagePercentComplete:
      actions.length > 0
        ? Math.round(
            actions.reduce((sum, item) => sum + item.percentComplete, 0) /
              actions.length
          )
        : 0,
  };

  const dashboard: DashboardSummary = {
    confirmedTier,
    confirmedTierRule,
    deploymentBlocked: confirmedTier === 'Extreme',
    alignmentStatus: alignment.status,
    alignmentDescription: alignment.description,
    applicableTotal,
    libraryApplicableCount: libraryRisks.filter((r) => r.applicable).length,
    questionBankCount: questionBankRisks.length,
    customCount: customRisks.length,
    scoredCount,
    unscoredCount,
    completenessPercent,
    inherentBandCounts,
    residualBandCounts,
    controlImpact: {
      avgInherentScore,
      avgResidualScore,
      exposureReductionPercent,
      risksReducedCount,
    },
    urgentRiskCount,
    top5ResidualRisks,
    byCategory: buildCategorySummaries(
      applicableRisks,
      (r) => r.category,
      Object.keys(data.lists.aiRiskCategoryToErmCategory)
    ),
    byErmCategory: buildCategorySummaries(
      applicableRisks,
      (r) => r.ermCategory,
      data.lists.ermCategories
    ),
    actionSummary,
  };

  const heatMapMatrix = buildHeatMapMatrix(applicableRisks, data);

  return {
    stage1,
    allRisks,
    applicableRisks,
    libraryRisks,
    questionBankRisks,
    customRisks,
    heatMapMatrix,
    dashboard,
  };
}
