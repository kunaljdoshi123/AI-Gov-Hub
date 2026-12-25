import test from 'node:test';
import assert from 'node:assert/strict';
import { frameworkData } from '../data/frameworkData';
import {
  buildHeatMapMatrix,
  calculateConfirmedTier,
  calculateInherentScore,
  calculateResidualScore,
  evaluateAssessment,
  evaluateStage1,
  evaluateTierAlignment,
  expandIntakeTriggers,
  getNextActionId,
  getNextCustomRiskId,
  getPriorityForRating,
  getQuestionBankRisksForSystemType,
  getRatingBand,
  getResidualReductionFactor,
  isActionOverdue,
} from './scoringEngine';
import {
  createEmptyAssessmentState,
  createSampleAssessmentState,
} from './storage';
import type { YesNoAnswer } from '../types/riskFramework';

test('framework data integrity matches DCT-ERM-PY-001 counts', () => {
  assert.equal(frameworkData.intakeQuestions.length, 11);
  assert.equal(frameworkData.riskLibrary.length, 67);
  assert.equal(frameworkData.questionBank.length, 48);
  assert.equal(frameworkData.controlLibrary.length, 35);
  assert.equal(frameworkData.lists.aiSystemTypes.length, 8);
});

test('Stage 1 trigger expansion maps 11 Yes answers to all 16 trigger codes and weight 30', () => {
  const allYes: Record<string, YesNoAnswer> = {};
  for (const q of frameworkData.intakeQuestions) {
    allYes[q.id] = 'Yes';
  }
  const result = expandIntakeTriggers(allYes);
  assert.equal(result.answeredCount, 11);
  assert.equal(result.yesCount, 11);
  assert.equal(result.noCount, 0);
  assert.equal(result.activeTriggers.length, 16);
  assert.equal(result.allPossibleTriggers.length, 16);
  assert.equal(result.weightedScore, 30);
  assert.equal(result.maxPossibleScore, 30);
});

test('Stage 1 Provisional Tier overrides: IS-02 AND IS-04 -> Extreme, either alone -> High', () => {
  const bothYes = evaluateStage1({
    'DCT-SA-DA-IS-02': 'Yes',
    'DCT-SA-DA-IS-04': 'Yes',
  });
  assert.equal(bothYes.provisionalTier, 'Extreme');
  assert.equal(bothYes.overrideApplied, 'extreme');
  assert.equal(bothYes.nonOverrideMaxScore, 23);
  assert.match(bothYes.flagTitle ?? '', /Dual Override/);
  assert.equal(
    bothYes.governanceDirective,
    frameworkData.scoringRules.stage1ProvisionalTier.governanceDirectives.Extreme
  );

  const onlyIs02 = evaluateStage1({
    'DCT-SA-DA-IS-02': 'Yes',
    'DCT-SA-DA-IS-04': 'No',
  });
  assert.equal(onlyIs02.provisionalTier, 'High');
  assert.equal(onlyIs02.overrideApplied, 'high');
  assert.match(onlyIs02.flagTitle ?? '', /Mandatory Override/);

  const onlyIs04 = evaluateStage1({
    'DCT-SA-DA-IS-02': 'No',
    'DCT-SA-DA-IS-04': 'Yes',
  });
  assert.equal(onlyIs04.provisionalTier, 'High');
  assert.equal(onlyIs04.overrideApplied, 'high');
  assert.match(onlyIs04.flagTitle ?? '', /Mandatory Override/);
});

test('Stage 1 Provisional Tier score bands and >18 activated risks backstop', () => {
  // All No -> score 0, 16 ALWAYS risks (<= 18) -> Low
  const allNo: Record<string, YesNoAnswer> = {};
  for (const q of frameworkData.intakeQuestions) {
    allNo[q.id] = 'No';
  }
  const lowCase = evaluateStage1(allNo);
  assert.equal(lowCase.weightedScore, 0);
  assert.equal(lowCase.activatedLibraryRisks, 16);
  assert.equal(lowCase.provisionalTier, 'Low');
  assert.equal(lowCase.backstopApplied, false);
  assert.equal(lowCase.flagTitle, null);

  // IS-05 (weight 1, GENAI) activates 16 ALWAYS + GENAI risks (> 18) while score = 1 <= 5 -> Backstop forces Medium!
  const backstopCase = evaluateStage1({
    ...allNo,
    'DCT-SA-DA-IS-05': 'Yes',
  });
  assert.equal(backstopCase.weightedScore, 1);
  assert.ok(backstopCase.activatedLibraryRisks > 18);
  assert.equal(backstopCase.provisionalTier, 'Medium');
  assert.equal(backstopCase.backstopApplied, true);
  assert.match(backstopCase.flagTitle ?? '', /Backstop/);

  // Score 6-12 without overrides -> Medium (IS-08 weight 3 + IS-11 weight 3 = 6)
  const mediumCase = evaluateStage1({
    ...allNo,
    'DCT-SA-DA-IS-08': 'Yes',
    'DCT-SA-DA-IS-11': 'Yes',
  });
  assert.equal(mediumCase.weightedScore, 6);
  assert.equal(mediumCase.provisionalTier, 'Medium');
  assert.equal(mediumCase.backstopApplied, false);

  // Score >= 13 without overrides -> High (IS-01:5 + IS-08:3 + IS-09:3 + IS-11:3 = 14)
  const highCase = evaluateStage1({
    ...allNo,
    'DCT-SA-DA-IS-01': 'Yes',
    'DCT-SA-DA-IS-08': 'Yes',
    'DCT-SA-DA-IS-09': 'Yes',
    'DCT-SA-DA-IS-11': 'Yes',
  });
  assert.equal(highCase.weightedScore, 14);
  assert.equal(highCase.provisionalTier, 'High');
  assert.equal(highCase.overrideApplied, 'none');
});

test('Stage 2 rating bands, reduction factors, residual formula, and priority mapping', () => {
  // Rating band boundaries
  assert.equal(getRatingBand(0), 'Low');
  assert.equal(getRatingBand(4), 'Low');
  assert.equal(getRatingBand(5), 'Medium');
  assert.equal(getRatingBand(9), 'Medium');
  assert.equal(getRatingBand(10), 'High');
  assert.equal(getRatingBand(19), 'High');
  assert.equal(getRatingBand(20), 'Extreme');
  assert.equal(getRatingBand(25), 'Extreme');

  // Reduction factor lookup
  assert.equal(getResidualReductionFactor('Implemented', 'High'), 0.4);
  assert.equal(getResidualReductionFactor('Implemented', 'Medium'), 0.6);
  assert.equal(getResidualReductionFactor('Implemented', 'Low'), 0.8);
  assert.equal(getResidualReductionFactor('Partially Implemented', 'High'), 0.7);
  assert.equal(getResidualReductionFactor('Partially Implemented', 'Medium'), 0.8);
  assert.equal(getResidualReductionFactor('Partially Implemented', 'Low'), 0.9);
  assert.equal(getResidualReductionFactor('Planned', 'High'), 0.9);
  assert.equal(getResidualReductionFactor('Planned', 'Low'), 0.9);
  assert.equal(getResidualReductionFactor('None', 'High'), 1.0);
  assert.equal(getResidualReductionFactor('', ''), 1.0);

  // Inherent & Residual score formulas including floor of 1
  assert.equal(calculateInherentScore(4, 5), 20);
  assert.equal(calculateInherentScore(null, 5), null);
  assert.equal(calculateResidualScore(20, 0.9), 18);
  assert.equal(calculateResidualScore(16, 0.9), 14); // Math.round(14.4) = 14
  assert.equal(calculateResidualScore(16, 0.8), 13); // Math.round(12.8) = 13
  assert.equal(calculateResidualScore(1, 0.4), 1); // Math.max(1, Math.round(0.4)) = 1

  // Priority mapping
  assert.equal(getPriorityForRating('Extreme'), 'Urgent');
  assert.equal(getPriorityForRating('High'), 'High');
  assert.equal(getPriorityForRating('Medium'), 'Standard');
  assert.equal(getPriorityForRating('Low'), 'Standard');
});

test('Question Bank loads 6 risks with IDs DCT-SA-DA-RR-068 to RR-073 per AI system type', () => {
  for (const systemType of frameworkData.lists.aiSystemTypes) {
    const loaded = getQuestionBankRisksForSystemType(systemType);
    assert.equal(loaded.length, 6, `Expected 6 QB entries for ${systemType}`);
    assert.equal(loaded[0].riskId, 'DCT-SA-DA-RR-068');
    assert.equal(loaded[5].riskId, 'DCT-SA-DA-RR-073');
  }
  assert.equal(getQuestionBankRisksForSystemType('').length, 0);
});

test('Confirmed Tier roll-up never averages away high/extreme risks', () => {
  assert.equal(
    calculateConfirmedTier(0, { Extreme: 0, High: 0, Medium: 0, Low: 0 }),
    'Not assessed'
  );
  assert.equal(
    calculateConfirmedTier(10, { Extreme: 1, High: 0, Medium: 0, Low: 9 }),
    'Extreme'
  );
  assert.equal(
    calculateConfirmedTier(10, { Extreme: 0, High: 3, Medium: 0, Low: 7 }),
    'High'
  );
  assert.equal(
    calculateConfirmedTier(10, { Extreme: 0, High: 2, Medium: 0, Low: 8 }),
    'Medium'
  );
  assert.equal(
    calculateConfirmedTier(10, { Extreme: 0, High: 0, Medium: 3, Low: 7 }),
    'Medium'
  );
  assert.equal(
    calculateConfirmedTier(10, { Extreme: 0, High: 0, Medium: 2, Low: 8 }),
    'Low'
  );
});

test('Tier alignment detects Pending, Aligned, Escalated, and De-escalated states', () => {
  assert.equal(evaluateTierAlignment('High', 'Not assessed').status, 'Pending');
  assert.equal(evaluateTierAlignment('High', 'High').status, 'Aligned');
  assert.equal(evaluateTierAlignment('Medium', 'Extreme').status, 'Escalated');
  assert.equal(evaluateTierAlignment('High', 'Medium').status, 'De-escalated');
});

test('Full end-to-end evaluation of sampleUseCase produces deterministic expected outputs', () => {
  const sampleState = createSampleAssessmentState();
  const evaluation = evaluateAssessment(sampleState);

  // Stage 1 checks for DCT Visitor Experience Chatbot (GenAI)
  assert.equal(evaluation.stage1.answeredCount, 11);
  assert.equal(evaluation.stage1.isComplete, true);
  assert.equal(evaluation.stage1.weightedScore, 15);
  assert.equal(evaluation.stage1.provisionalTier, 'High');
  assert.equal(evaluation.stage1.overrideApplied, 'none');

  // Stage 2 checks: 6 Question Bank risks loaded for Conversational Assistant / Chatbot
  assert.equal(evaluation.questionBankRisks.length, 6);
  assert.equal(evaluation.dashboard.questionBankCount, 6);
  assert.equal(evaluation.dashboard.scoredCount, 56);
  assert.equal(evaluation.dashboard.confirmedTier, 'High');
  assert.equal(evaluation.dashboard.deploymentBlocked, false);
  assert.equal(evaluation.dashboard.alignmentStatus, 'Aligned');

  // Top 5 residual risks should lead with RR-060 (residual 18) and RR-041 (residual 14)
  assert.equal(evaluation.dashboard.top5ResidualRisks.length, 5);
  assert.equal(evaluation.dashboard.top5ResidualRisks[0].riskId, 'DCT-SA-DA-RR-060');
  assert.equal(evaluation.dashboard.top5ResidualRisks[0].residualScore, 18);
  assert.equal(evaluation.dashboard.top5ResidualRisks[1].riskId, 'DCT-SA-DA-RR-041');
  assert.equal(evaluation.dashboard.top5ResidualRisks[1].residualScore, 14);

  // Heat map aggregation totals must equal scored applicable risk count
  const matrix = buildHeatMapMatrix(evaluation.applicableRisks);
  assert.equal(matrix.length, 5);
  assert.equal(matrix[0].length, 5);
  const totalInherentInMatrix = matrix
    .flat()
    .reduce((sum, cell) => sum + cell.inherentRisks.length, 0);
  const totalResidualInMatrix = matrix
    .flat()
    .reduce((sum, cell) => sum + cell.residualRisks.length, 0);
  assert.equal(totalInherentInMatrix, evaluation.dashboard.scoredCount);
  assert.equal(totalResidualInMatrix, evaluation.dashboard.scoredCount);
});

test('Empty assessment state and custom risk ID generation work cleanly', () => {
  const empty = createEmptyAssessmentState();
  const evaluation = evaluateAssessment(empty);
  assert.equal(evaluation.stage1.answeredCount, 0);
  assert.equal(evaluation.stage1.weightedScore, 0);
  assert.equal(evaluation.dashboard.confirmedTier, 'Not assessed');
  assert.equal(evaluation.dashboard.alignmentStatus, 'Pending');
  assert.equal(evaluation.dashboard.scoredCount, 0);
  assert.equal(getNextCustomRiskId([]), 'DCT-SA-DA-RR-074');
  assert.equal(
    getNextCustomRiskId([
      {
        riskId: 'DCT-SA-DA-RR-074',
        dctTrustControlId: '',
        category: 'Operational',
        ermCategory: 'Operational',
        riskName: 'Custom Risk',
        riskDescription: 'Custom description',
        stage: 'Operations & Monitoring',
        assessmentQuestion: 'Custom question?',
        nistAiRmfRef: '',
        suggestedControls: [],
      },
    ]),
    'DCT-SA-DA-RR-075'
  );
});

test('Top 5 Residual Risks breaks ties strictly by lowest Risk ID number (Excel ResidualScore*1000 - row)', () => {
  const state = createEmptyAssessmentState();
  // Always-applicable risks include RR-001, RR-005, RR-006, RR-007, RR-008
  const alwaysRisks = frameworkData.riskLibrary
    .filter((r) => r.trigger === 'ALWAYS')
    .slice(0, 6);

  // Give higher-ID risk a higher inherent score (5*4=20, Implemented/Low 0.8 => residual 16)
  // and lower-ID risk a lower inherent score (4*4=16, None 1.0 => residual 16).
  // Both tie at Residual = 16 -> lowest Risk ID MUST rank first!
  const lowerIdRisk = alwaysRisks[0];
  const higherIdRisk = alwaysRisks[1];

  state.riskAssessments[lowerIdRisk.riskId] = {
    likelihood: 4,
    impact: 4,
    controlsApplied: '',
    controlEffectiveness: '',
    implementationStatus: 'None',
    treatmentOption: 'Treatment',
    riskOwner: '',
    targetDate: '',
  };
  state.riskAssessments[higherIdRisk.riskId] = {
    likelihood: 5,
    impact: 4,
    controlsApplied: 'Control',
    controlEffectiveness: 'Low',
    implementationStatus: 'Implemented',
    treatmentOption: 'Treatment',
    riskOwner: '',
    targetDate: '',
  };

  const evaluated = evaluateAssessment(state, frameworkData, '2026-06-01');
  assert.equal(evaluated.dashboard.top5ResidualRisks.length, 2);
  assert.equal(evaluated.dashboard.top5ResidualRisks[0].residualScore, 16);
  assert.equal(evaluated.dashboard.top5ResidualRisks[1].residualScore, 16);
  assert.equal(evaluated.dashboard.top5ResidualRisks[0].riskId, lowerIdRisk.riskId);
  assert.equal(evaluated.dashboard.top5ResidualRisks[1].riskId, higherIdRisk.riskId);
});

test('Overdue action detection, action ID sequencing, and 1-decimal completeness work deterministically', () => {
  assert.equal(
    isActionOverdue({ status: 'In Progress', targetDate: '2026-07-01' }, '2026-08-01'),
    true
  );
  assert.equal(
    isActionOverdue({ status: 'Completed', targetDate: '2026-07-01' }, '2026-08-01'),
    false
  );
  assert.equal(
    isActionOverdue({ status: 'Not Started', targetDate: '2026-09-01' }, '2026-08-01'),
    false
  );
  assert.equal(
    isActionOverdue({ status: 'Not Started', targetDate: '' }, '2026-08-01'),
    false
  );

  const sample = createSampleAssessmentState();
  assert.equal(getNextActionId(sample.actionTracker), 'A-007');
  assert.equal(getNextActionId([]), 'A-001');

  // Evaluate sample at 2026-07-20: A-006 (2026-07-15) is overdue; others are not yet due
  const evalMidJuly = evaluateAssessment(sample, frameworkData, '2026-07-20');
  assert.equal(evalMidJuly.dashboard.completenessPercent, 88.9);
  assert.equal(evalMidJuly.dashboard.urgentRiskCount, 0);
  assert.equal(evalMidJuly.dashboard.actionSummary.open, 6);
  assert.equal(evalMidJuly.dashboard.actionSummary.overdue, 1);

  // Evaluate sample at 2026-12-05: all 6 non-completed actions are overdue
  const evalDec = evaluateAssessment(sample, frameworkData, '2026-12-05');
  assert.equal(evalDec.dashboard.actionSummary.overdue, 6);
  assert.ok(evalDec.dashboard.controlImpact.avgInherentScore > evalDec.dashboard.controlImpact.avgResidualScore);
  assert.ok(evalDec.dashboard.controlImpact.exposureReductionPercent > 0);
  assert.ok(evalDec.dashboard.controlImpact.risksReducedCount > 0);
});
