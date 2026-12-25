export type RiskRatingBand = 'Extreme' | 'High' | 'Medium' | 'Low';
export type ConfirmedTier = RiskRatingBand | 'Not assessed';
export type YesNoAnswer = 'Yes' | 'No' | '';

export type ControlEffectiveness = 'High' | 'Medium' | 'Low' | '';
export type ImplementationStatus =
  | 'Implemented'
  | 'Partially Implemented'
  | 'Planned'
  | 'None'
  | '';

export type TreatmentOption =
  | 'Avoidance'
  | 'Treatment'
  | 'Transfer or Sharing'
  | 'Acceptance'
  | '';

export type ActionPriority = 'Urgent' | 'High' | 'Standard';
export type ActionStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Blocked'
  | 'Overdue';

export type ReviewCycle = 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual' | '';

export type ErmCategory =
  | 'Strategic'
  | 'Financial'
  | 'Operational'
  | 'Compliance'
  | 'Reputational';

export type NavigationView =
  | 'home'
  | 'dashboard'
  | 'intake'
  | 'register'
  | 'actions';

// --- JSON Framework Schema ---

export interface FrameworkMetadata {
  documentName: string;
  governingInstrument: string;
  frameworkVersion: string;
}

export interface FrameworkLists {
  aiLifecycleStages: string[];
  aiRiskCategoryToErmCategory: Record<string, ErmCategory>;
  ermCategories: ErmCategory[];
  aiSystemTypes: string[];
}

export interface RatingBandThreshold {
  band: RiskRatingBand;
  min: number;
  max: number;
}

export interface ScaleItem {
  score: number;
  label: string;
  definition: string;
}

export interface RatingBandDetail {
  band: RiskRatingBand;
  range: string;
  requiredResponse: string;
}

export interface TreatmentOptionDetail {
  option: Exclude<TreatmentOption, ''>;
  definition: string;
}

export interface ScoringRules {
  stage1ProvisionalTier: {
    overrides: {
      extremeCondition: string;
      highCondition: string;
    };
    scoreThresholds: {
      highMin: number;
      mediumMin: number;
      lowMax: number;
    };
    backstop: {
      rule: string;
    };
    governanceDirectives: Record<RiskRatingBand, string>;
  };
  stage2Scoring: {
    inherentScoreFormula: string;
    ratingBands: RatingBandThreshold[];
    residualReductionFactors: Record<
      Exclude<ImplementationStatus, ''>,
      Record<Exclude<ControlEffectiveness, ''>, number>
    >;
    residualScoreFormula: string;
    priorityMapping: Record<RiskRatingBand, ActionPriority>;
    confirmedTierRollUp: Record<ConfirmedTier, string>;
  };
  likelihoodScale: ScaleItem[];
  impactScale: ScaleItem[];
  ratingBandDetails: RatingBandDetail[];
  treatmentOptions: TreatmentOptionDetail[];
}

export interface IntakeQuestion {
  id: string;
  question: string;
  primaryLifecycleStage: string;
  guidance: string;
  weight: number;
  triggerCodeRaw: string;
  triggers: string[];
}

export interface RiskLibraryItem {
  riskId: string;
  dctTrustControlId: string;
  category: string;
  ermCategory: ErmCategory;
  riskName: string;
  riskDescription: string;
  stage: string;
  assessmentQuestion: string;
  trigger: string;
  triggerTokens: string[];
  nistAiRmfRef: string;
  suggestedControls: string[];
}

export interface QuestionBankItem {
  bankId: string;
  aiSystemType: string;
  category: string;
  ermCategory: ErmCategory;
  riskName: string;
  riskDescription: string;
  assessmentQuestion: string;
  stage: string;
  nistAiRmfRef: string;
  suggestedControls: string[];
  dctTrustControlId: string;
}

export interface ControlLibraryItem {
  controlId: string;
  category: string;
  controlName: string;
  controlDescription: string;
  type: 'Preventive' | 'Detective' | 'Corrective';
  maxEffectiveness: 'High' | 'Medium' | 'Low';
  implementationEffort: 'High' | 'Medium' | 'Low';
  dctTrustControlId: string;
}

export interface UseCaseMetadata {
  useCaseName: string;
  aiSystemType: string;
  productOwner: string;
  businessUnit: string;
  assessor: string;
  assessmentDate: string;
  reviewCycle: string;
}

export interface RiskAssessmentInput {
  likelihood: number | null;
  impact: number | null;
  controlsApplied: string;
  controlEffectiveness: ControlEffectiveness;
  implementationStatus: ImplementationStatus;
  treatmentOption: TreatmentOption;
  riskOwner: string;
  targetDate: string;
  notes?: string;
}

export interface CustomContextRisk {
  riskId: string;
  dctTrustControlId: string;
  category: string;
  ermCategory: ErmCategory;
  riskName: string;
  riskDescription: string;
  stage: string;
  assessmentQuestion: string;
  nistAiRmfRef: string;
  suggestedControls: string[];
}

export interface ActionTrackerItem {
  actionId: string;
  riskId: string;
  riskName: string;
  mitigationAction: string;
  actionOwner: string;
  priority: ActionPriority;
  startDate: string;
  targetDate: string;
  status: ActionStatus;
  percentComplete: number;
}

export interface SampleUseCase {
  metadata: UseCaseMetadata;
  intakeAnswers: Record<string, YesNoAnswer>;
  riskAssessments: Record<string, RiskAssessmentInput>;
  actionTracker: ActionTrackerItem[];
}

export interface DctRiskFrameworkData {
  frameworkMetadata: FrameworkMetadata;
  lists: FrameworkLists;
  scoringRules: ScoringRules;
  intakeQuestions: IntakeQuestion[];
  riskLibrary: RiskLibraryItem[];
  questionBank: QuestionBankItem[];
  controlLibrary: ControlLibraryItem[];
  sampleUseCase: SampleUseCase;
}

// --- Runtime Assessment State ---

export interface AssessmentState {
  schemaVersion: number;
  lastUpdatedAt: string;
  isSampleLoaded: boolean;
  metadata: UseCaseMetadata;
  intakeAnswers: Record<string, YesNoAnswer>;
  riskAssessments: Record<string, RiskAssessmentInput>;
  customContextRisks: CustomContextRisk[];
  actionTracker: ActionTrackerItem[];
}

// --- Deterministic Scoring Engine Outputs ---

export type TierAlignmentStatus =
  | 'Pending'
  | 'Aligned'
  | 'Escalated'
  | 'De-escalated';

export type RiskSource = 'library' | 'questionBank' | 'custom';

export interface Stage1Evaluation {
  answeredCount: number;
  totalQuestions: number;
  isComplete: boolean;
  yesCount: number;
  noCount: number;
  weightedScore: number;
  maxPossibleScore: number;
  nonOverrideMaxScore: number;
  activeTriggers: string[];
  allPossibleTriggers: string[];
  activatedLibraryRisks: number;
  totalLibraryRisks: number;
  provisionalTier: RiskRatingBand;
  overrideApplied: 'extreme' | 'high' | 'none';
  backstopApplied: boolean;
  flagTitle: string | null;
  tierRationale: string;
  governanceDirective: string;
}

export interface EvaluatedRisk {
  riskId: string;
  source: RiskSource;
  bankId?: string;
  dctTrustControlId: string;
  category: string;
  ermCategory: ErmCategory;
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
  assessment: RiskAssessmentInput;
  isScored: boolean;
  inherentScore: number | null;
  inherentRating: RiskRatingBand | null;
  reductionFactor: number;
  residualScore: number | null;
  residualRating: RiskRatingBand | null;
  priority: ActionPriority | null;
  residualLikelihood: number | null;
  residualImpact: number | null;
}

export interface HeatMapCell {
  likelihood: number;
  impact: number;
  score: number;
  band: RiskRatingBand;
  inherentRisks: EvaluatedRisk[];
  residualRisks: EvaluatedRisk[];
}

export interface CategorySummary {
  name: string;
  applicableCount: number;
  scoredCount: number;
  inherentCounts: Record<RiskRatingBand, number>;
  residualCounts: Record<RiskRatingBand, number>;
  maxResidualScore: number;
}

export interface DashboardSummary {
  confirmedTier: ConfirmedTier;
  confirmedTierRule: string;
  deploymentBlocked: boolean;
  alignmentStatus: TierAlignmentStatus;
  alignmentDescription: string;
  applicableTotal: number;
  libraryApplicableCount: number;
  questionBankCount: number;
  customCount: number;
  scoredCount: number;
  unscoredCount: number;
  completenessPercent: number;
  inherentBandCounts: Record<RiskRatingBand, number>;
  residualBandCounts: Record<RiskRatingBand, number>;
  controlImpact: {
    avgInherentScore: number;
    avgResidualScore: number;
    exposureReductionPercent: number;
    risksReducedCount: number;
  };
  urgentRiskCount: number;
  top5ResidualRisks: EvaluatedRisk[];
  byCategory: CategorySummary[];
  byErmCategory: CategorySummary[];
  actionSummary: {
    total: number;
    urgent: number;
    high: number;
    standard: number;
    open: number;
    completed: number;
    inProgress: number;
    notStarted: number;
    overdue: number;
    blockedOrOverdue: number;
    averagePercentComplete: number;
  };
}

export interface FullAssessmentEvaluation {
  stage1: Stage1Evaluation;
  allRisks: EvaluatedRisk[];
  applicableRisks: EvaluatedRisk[];
  libraryRisks: EvaluatedRisk[];
  questionBankRisks: EvaluatedRisk[];
  customRisks: EvaluatedRisk[];
  heatMapMatrix: HeatMapCell[][]; // 5 rows (likelihood 5 -> 1) x 5 cols (impact 1 -> 5)
  dashboard: DashboardSummary;
}
