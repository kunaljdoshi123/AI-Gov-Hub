import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import type {
  AssessmentState,
  FullAssessmentEvaluation,
  RiskRatingBand,
  UseCaseMetadata,
  YesNoAnswer,
} from '../types/riskFramework';

interface Stage1IntakeViewProps {
  state: AssessmentState;
  evaluation: FullAssessmentEvaluation;
  onUpdateMetadata: <K extends keyof UseCaseMetadata>(
    field: K,
    value: UseCaseMetadata[K]
  ) => void;
  onAnswerQuestion: (questionId: string, answer: YesNoAnswer) => void;
  onProceedToStage2: () => void;
  stickyTopOffsetPx?: number;
}

const REVIEW_CYCLE_OPTIONS = ['Quarterly', 'Semi-Annual', 'Annual'] as const;

const OVERRIDE_QUESTION_IDS = new Set([
  'DCT-SA-DA-IS-02',
  'DCT-SA-DA-IS-04',
]);

const SCREENING_DOMAINS: Array<{
  id: string;
  eyebrow: string;
  title: string;
  questionIds: string[];
}> = [
  {
    id: 'privacy',
    eyebrow: '01 · Data Privacy & Sensitivity',
    title: 'Personal & Special-Category Data Exposure',
    questionIds: ['DCT-SA-DA-IS-01', 'DCT-SA-DA-IS-02'],
  },
  {
    id: 'human',
    eyebrow: '02 · Human Impact & Autonomy',
    title: 'Public Reach, Autonomous Decisions & Redress',
    questionIds: ['DCT-SA-DA-IS-03', 'DCT-SA-DA-IS-04', 'DCT-SA-DA-IS-07'],
  },
  {
    id: 'capability',
    eyebrow: '03 · AI Capability & Cultural Context',
    title: 'Generative, Agentic & Bilingual Arabic Exposure',
    questionIds: ['DCT-SA-DA-IS-05', 'DCT-SA-DA-IS-06', 'DCT-SA-DA-IS-08'],
  },
  {
    id: 'supply-chain',
    eyebrow: '04 · Supply Chain, Data & Financial',
    title: 'External Vendors, DCT Data Pipelines & Financial Authority',
    questionIds: ['DCT-SA-DA-IS-09', 'DCT-SA-DA-IS-10', 'DCT-SA-DA-IS-11'],
  },
];

function countUnlockedRisksForTriggers(triggers: string[]): number {
  const triggerSet = new Set(triggers);
  return frameworkData.riskLibrary.filter(
    (risk) =>
      risk.trigger !== 'ALWAYS' &&
      risk.triggerTokens.some((token) => triggerSet.has(token))
  ).length;
}

const DARK_TIER_STYLES: Record<
  RiskRatingBand,
  {
    surface: string;
    valueText: string;
    badgeLabel: string;
  }
> = {
  Extreme: {
    surface: 'bg-[#B42318]/25 border border-[#FECDCA]/45',
    valueText: 'text-[#FEF3F2]',
    badgeLabel: 'Deployment Blocked Until Treated',
  },
  High: {
    surface: 'bg-[#E9A815]/15 border border-[#E9A815]/45',
    valueText: 'text-[#F5D680]',
    badgeLabel: 'Committee Review Required',
  },
  Medium: {
    surface: 'bg-[#1B52AA]/30 border border-[#93B4E8]/45',
    valueText: 'text-[#DCE8FA]',
    badgeLabel: 'AI Governance Lead Sign-Off',
  },
  Low: {
    surface: 'bg-[#157F52]/25 border border-[#A7F3D0]/40',
    valueText: 'text-[#A7F3D0]',
    badgeLabel: 'Risk Owner Sign-Off',
  },
};

export function Stage1IntakeView({
  state,
  evaluation,
  onUpdateMetadata,
  onAnswerQuestion,
  onProceedToStage2,
  stickyTopOffsetPx,
}: Stage1IntakeViewProps) {
  const [expandedGuidance, setExpandedGuidance] = useState<
    Record<string, boolean>
  >({});

  const { stage1, dashboard } = evaluation;
  const { intakeQuestions, lists } = frameworkData;

  const allGuidanceExpanded =
    intakeQuestions.length > 0 &&
    intakeQuestions.every((q) => Boolean(expandedGuidance[q.id]));

  const handleToggleAllGuidance = () => {
    if (allGuidanceExpanded) {
      setExpandedGuidance({});
    } else {
      const next: Record<string, boolean> = {};
      for (const q of intakeQuestions) {
        next[q.id] = true;
      }
      setExpandedGuidance(next);
    }
  };

  const handleToggleSingleGuidance = (id: string) => {
    setExpandedGuidance((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const darkTierStyle = DARK_TIER_STYLES[stage1.provisionalTier];
  const progressPercent = Math.round(
    (stage1.answeredCount / stage1.totalQuestions) * 100
  );

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
            Stage 1 · Preliminary Categorization
          </p>
          <h1 className="text-2xl sm:text-[1.9rem] font-bold tracking-tight text-[#16181D] mt-1">
            Stage 1: Intake Screening
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-3xl leading-relaxed">
            Capture use case profile metadata and answer the 11 weighted
            screening questions to compute Provisional Tier, active triggers, and
            applicable Stage 2 risks under DCT-ERM-PY-001.
          </p>
        </div>
      </div>

      {/* 12-Column Asymmetric Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 cols): Use Case Metadata + 11 Weighted Screening Questions */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Use Case Metadata */}
          <section
            aria-labelledby="use-case-metadata-heading"
            className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6"
          >
            <div className="border-b border-[#EEF0F4] pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                USE CASE PROFILE
              </p>
              <h2
                id="use-case-metadata-heading"
                className="text-base font-bold text-[#16181D] mt-0.5"
              >
                Use Case Metadata
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              {/* Use Case Name */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="meta-use-case-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Use Case Name
                </label>
                <input
                  id="meta-use-case-name"
                  type="text"
                  value={state.metadata.useCaseName}
                  onChange={(e) =>
                    onUpdateMetadata('useCaseName', e.target.value)
                  }
                  placeholder="e.g., DCT Visitor Experience Chatbot (GenAI)"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
                />
              </div>

              {/* AI System Type */}
              <div>
                <label
                  htmlFor="meta-ai-system-type"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  AI System Type
                </label>
                <select
                  id="meta-ai-system-type"
                  value={state.metadata.aiSystemType}
                  onChange={(e) =>
                    onUpdateMetadata('aiSystemType', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors cursor-pointer"
                >
                  <option value="">Select AI system type...</option>
                  {lists.aiSystemTypes.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#667085] mt-1.5">
                  {state.metadata.aiSystemType ? (
                    <>
                      Auto-loads{' '}
                      <span className="font-mono-num font-semibold text-[#1B52AA]">
                        6
                      </span>{' '}
                      Question Bank risks (
                      <span className="font-mono-num">
                        DCT-SA-DA-RR-068–073
                      </span>
                      ) in Stage 2.
                    </>
                  ) : (
                    'Selecting a system type loads 6 tailored Question Bank risks in Stage 2.'
                  )}
                </p>
              </div>

              {/* Business Unit */}
              <div>
                <label
                  htmlFor="meta-business-unit"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Business Unit
                </label>
                <input
                  id="meta-business-unit"
                  type="text"
                  value={state.metadata.businessUnit}
                  onChange={(e) =>
                    onUpdateMetadata('businessUnit', e.target.value)
                  }
                  placeholder="e.g., Digital Products & Channels"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
                />
              </div>

              {/* Product Owner */}
              <div>
                <label
                  htmlFor="meta-product-owner"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Product Owner
                </label>
                <input
                  id="meta-product-owner"
                  type="text"
                  value={state.metadata.productOwner}
                  onChange={(e) =>
                    onUpdateMetadata('productOwner', e.target.value)
                  }
                  placeholder="Name or role of business risk owner"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
                />
              </div>

              {/* Assessor */}
              <div>
                <label
                  htmlFor="meta-assessor"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Assessor
                </label>
                <input
                  id="meta-assessor"
                  type="text"
                  value={state.metadata.assessor}
                  onChange={(e) => onUpdateMetadata('assessor', e.target.value)}
                  placeholder="e.g., AI Governance Team"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
                />
              </div>

              {/* Assessment Date */}
              <div>
                <label
                  htmlFor="meta-assessment-date"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Assessment Date
                </label>
                <input
                  id="meta-assessment-date"
                  type="date"
                  value={state.metadata.assessmentDate}
                  onChange={(e) =>
                    onUpdateMetadata('assessmentDate', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors"
                />
              </div>

              {/* Review Cycle */}
              <div>
                <label
                  htmlFor="meta-review-cycle"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Review Cycle
                </label>
                <select
                  id="meta-review-cycle"
                  value={state.metadata.reviewCycle}
                  onChange={(e) =>
                    onUpdateMetadata('reviewCycle', e.target.value)
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors cursor-pointer"
                >
                  {REVIEW_CYCLE_OPTIONS.map((cycle) => (
                    <option key={cycle} value={cycle}>
                      {cycle}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Card 2: 11 Weighted Screening Questions */}
          <section
            aria-labelledby="screening-questions-heading"
            className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden"
          >
            {/* Card Header with Progress Indicator & Expand/Collapse All */}
            <div className="px-5 sm:px-6 py-5 border-b border-[#E4E7EC] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                    WEIGHTED SCREENING QUESTIONNAIRE
                  </p>
                  <h2
                    id="screening-questions-heading"
                    className="text-base font-bold text-[#16181D] mt-0.5"
                  >
                    11 Intake Screening Questions (IS-01 to IS-11)
                  </h2>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="font-mono-num text-sm font-bold text-[#16181D]">
                      {stage1.answeredCount} / {stage1.totalQuestions}
                    </span>{' '}
                    <span className="text-xs font-medium text-[#525866]">
                      Answered
                    </span>
                  </div>

                  <span
                    className="h-4 w-px bg-[#E4E7EC]"
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={handleToggleAllGuidance}
                    className="text-xs font-semibold text-[#1B52AA] hover:text-[#143F85] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
                  >
                    {allGuidanceExpanded
                      ? 'Collapse All Guidance'
                      : 'Expand All Guidance'}
                  </button>
                </div>
              </div>

              {/* Crisp Progress Bar */}
              <div
                className="h-1.5 w-full bg-[#EEF0F4] rounded-sm overflow-hidden"
                role="progressbar"
                aria-label="Intake screening progress"
                aria-valuenow={stage1.answeredCount}
                aria-valuemin={0}
                aria-valuemax={stage1.totalQuestions}
              >
                <div
                  className="h-full bg-[#1B52AA] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Logically Divided 4-Domain Executive Screening Questionnaire */}
            <div className="divide-y divide-[#E4E7EC]">
              {SCREENING_DOMAINS.map((domain) => {
                const domainQuestions = domain.questionIds
                  .map((id) => intakeQuestions.find((q) => q.id === id))
                  .filter((q): q is (typeof intakeQuestions)[number] => Boolean(q));

                const domainAnswered = domainQuestions.filter(
                  (q) =>
                    state.intakeAnswers[q.id] === 'Yes' ||
                    state.intakeAnswers[q.id] === 'No'
                ).length;

                return (
                  <div key={domain.id}>
                    {/* Executive Domain Sub-Header */}
                    <div className="px-5 sm:px-6 py-3 bg-[#F6F7F9] border-b border-[#EEF0F4] flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A6B06]">
                          {domain.eyebrow}
                        </span>
                        <h3 className="text-xs sm:text-[13px] font-bold text-[#16181D] mt-0.5">
                          {domain.title}
                        </h3>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-[#525866] shrink-0">
                        {domainAnswered}/{domainQuestions.length}
                      </span>
                    </div>

                    <div className="divide-y divide-[#EEF0F4]">
                      {domainQuestions.map((q) => {
                        const answer = state.intakeAnswers[q.id] ?? '';
                        const isYes = answer === 'Yes';
                        const isNo = answer === 'No';
                        const isOverrideQuestion = OVERRIDE_QUESTION_IDS.has(
                          q.id
                        );
                        const isGuidanceOpen = Boolean(expandedGuidance[q.id]);
                        const liveScore = isYes ? q.weight : 0;
                        const unlockedCount = countUnlockedRisksForTriggers(
                          q.triggers
                        );

                        return (
                          <div
                            key={q.id}
                            className={
                              isOverrideQuestion
                                ? isYes
                                  ? 'px-5 sm:px-6 py-5 bg-[#FDF3D7]/35 border-l-[3px] border-l-[#E5A91A] transition-colors'
                                  : 'px-5 sm:px-6 py-5 hover:bg-[#F6F7F9]/60 border-l-[3px] border-l-[#E5A91A]/60 transition-colors'
                                : isYes
                                  ? 'px-5 sm:px-6 py-5 bg-[#DCE7FB]/15 transition-colors'
                                  : 'px-5 sm:px-6 py-5 hover:bg-[#F6F7F9]/60 transition-colors'
                            }
                          >
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                              {/* Left: ID, Trigger Code, Stage 2 Impact, Question, Guidance */}
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                                  <span className="font-mono-num text-xs font-semibold text-[#667085]">
                                    {q.id}
                                  </span>
                                  <span
                                    className="text-[#D0D5DD]"
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>
                                  <span
                                    className={
                                      isYes
                                        ? 'bg-[#EBF2FE] border border-[#1B52AA]/30 rounded px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#1B52AA]'
                                        : 'bg-[#F6F7F9] border border-[#E4E7EC] rounded px-2 py-0.5 font-mono-num text-[11px] text-[#344054]'
                                    }
                                  >
                                    {q.triggerCodeRaw}
                                  </span>
                                  <span className="font-mono-num text-[11px] text-[#667085]">
                                    {isYes
                                      ? `+${unlockedCount} Stage 2 risks active`
                                      : `Unlocks ${unlockedCount} Stage 2 risks`}
                                  </span>
                                  {isOverrideQuestion && (
                                    <span className="text-[11px] font-bold text-[#9A6B06]">
                                      · Mandatory Tier Override
                                    </span>
                                  )}
                                </div>

                                <p className="text-sm font-semibold text-[#16181D] leading-snug mt-2">
                                  {q.question}
                                </p>

                                <div className="mt-2.5">
                                  <button
                                    type="button"
                                    aria-expanded={isGuidanceOpen}
                                    aria-controls={`guidance-${q.id}`}
                                    onClick={() =>
                                      handleToggleSingleGuidance(q.id)
                                    }
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525866] hover:text-[#1B52AA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
                                  >
                                    <Info
                                      className="w-3.5 h-3.5 shrink-0"
                                      aria-hidden={true}
                                    />
                                    <span>How to Answer (Guidance)</span>
                                    {isGuidanceOpen ? (
                                      <ChevronUp
                                        className="w-3.5 h-3.5 shrink-0"
                                        aria-hidden={true}
                                      />
                                    ) : (
                                      <ChevronDown
                                        className="w-3.5 h-3.5 shrink-0"
                                        aria-hidden={true}
                                      />
                                    )}
                                  </button>

                                  {isGuidanceOpen && (
                                    <div
                                      id={`guidance-${q.id}`}
                                      className="mt-2 px-3.5 py-2.5 rounded-lg bg-[#F6F7F9] border border-[#E4E7EC] text-xs text-[#525866] leading-relaxed"
                                    >
                                      {q.guidance}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right: Segmented Yes / No Control + Weight & Live Score */}
                              <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2.5 shrink-0 md:min-w-[144px]">
                                <div
                                  role="group"
                                  aria-label={`Answer for ${q.id}`}
                                  className="inline-flex items-center p-1 bg-[#F2F4F7] border border-[#E4E7EC] rounded-lg gap-1"
                                >
                                  <button
                                    type="button"
                                    aria-pressed={isYes}
                                    aria-label={`${q.id} Yes`}
                                    onClick={() =>
                                      onAnswerQuestion(q.id, 'Yes')
                                    }
                                    className={
                                      isYes
                                        ? 'px-3.5 py-1.5 text-sm rounded-md bg-[#1A1C21] text-white font-semibold transition-colors cursor-pointer'
                                        : 'px-3.5 py-1.5 text-sm rounded-md text-[#525866] hover:text-[#16181D] font-medium transition-colors cursor-pointer'
                                    }
                                  >
                                    Yes
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={isNo}
                                    aria-label={`${q.id} No`}
                                    onClick={() => onAnswerQuestion(q.id, 'No')}
                                    className={
                                      isNo
                                        ? 'px-3.5 py-1.5 text-sm rounded-md bg-[#1A1C21] text-white font-semibold transition-colors cursor-pointer'
                                        : 'px-3.5 py-1.5 text-sm rounded-md text-[#525866] hover:text-[#16181D] font-medium transition-colors cursor-pointer'
                                    }
                                  >
                                    No
                                  </button>
                                </div>

                                <div className="text-right font-mono-num text-xs whitespace-nowrap">
                                  <span className="text-[#667085]">
                                    Wt {q.weight}
                                  </span>
                                  <span
                                    className="mx-1.5 text-[#D0D5DD]"
                                    aria-hidden="true"
                                  >
                                    |
                                  </span>
                                  <span
                                    className={
                                      isYes
                                        ? 'font-bold text-[#1B52AA]'
                                        : isNo
                                          ? 'font-semibold text-[#525866]'
                                          : 'font-medium text-[#98A2B3]'
                                    }
                                  >
                                    Score {answer === '' ? '—' : liveScore}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column (4 cols): Sticky Obsidian Provisional Risk Classification Panel */}
        <aside
          aria-label="Live Provisional Risk Classification"
          className={`lg:col-span-4 lg:sticky ${
            stickyTopOffsetPx === undefined ? 'lg:top-[92px]' : ''
          }`}
          style={
            stickyTopOffsetPx !== undefined
              ? { top: `${stickyTopOffsetPx}px` }
              : undefined
          }
        >
          <div className="bg-[#1A1C21] text-white border border-[#1A1C21] rounded-xl overflow-hidden">
            {/* Sovereign Gold 3px top accent bar */}
            <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />

            <div className="p-5 sm:p-6 space-y-5">
              {/* Header */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                  PROVISIONAL CLASSIFICATION
                </p>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Provisional Risk Classification
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1 truncate">
                  {state.metadata.useCaseName.trim() ||
                    'Untitled AI Use Case'}
                </p>
              </div>

              {/* Hero Metric: Provisional Risk Tier */}
              <div className={`rounded-lg p-4 ${darkTierStyle.surface}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#CBD5E1]">
                    Provisional Risk Tier
                  </span>
                  <span className="text-[11px] font-medium text-[#CBD5E1]">
                    {darkTierStyle.badgeLabel}
                  </span>
                </div>
                <div
                  data-testid="provisional-tier-value"
                  className={`text-[1.72rem] leading-none font-bold font-mono-num tracking-tight mt-2.5 ${darkTierStyle.valueText}`}
                >
                  {stage1.provisionalTier}
                </div>
              </div>

              {/* Explicit Override or > 18 Backstop Callout */}
              {(stage1.overrideApplied !== 'none' ||
                stage1.backstopApplied) && (
                <div
                  role="status"
                  className={
                    stage1.overrideApplied === 'extreme'
                      ? 'rounded-lg p-3.5 bg-[#B42318]/20 border border-[#FECDCA]/45 space-y-1.5'
                      : 'rounded-lg p-3.5 bg-[#E9A815]/15 border border-[#E9A815]/45 space-y-1.5'
                  }
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={
                        stage1.overrideApplied === 'extreme'
                          ? 'w-4 h-4 text-[#FECDCA] shrink-0 mt-0.5'
                          : 'w-4 h-4 text-[#E9A815] shrink-0 mt-0.5'
                      }
                      aria-hidden={true}
                    />
                    <div className="min-w-0">
                      <p
                        className={
                          stage1.overrideApplied === 'extreme'
                            ? 'text-xs font-bold text-[#FEF3F2]'
                            : 'text-xs font-bold text-[#FDF3D7]'
                        }
                      >
                        {stage1.flagTitle}
                      </p>
                      <p className="text-xs text-[#CBD5E1] mt-1 leading-relaxed">
                        {stage1.tierRationale}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tabular Metrics: Total Weighted Score & Library Risks Activated */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                <div>
                  <div className="text-xs text-[#CBD5E1]">
                    Total Weighted Score
                  </div>
                  <div
                    data-testid="weighted-score-value"
                    className="text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-white mt-2"
                  >
                    {stage1.weightedScore}
                    <span className="text-sm font-medium text-[#94A3B8]">
                      /{stage1.maxPossibleScore}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#94A3B8] font-mono-num mt-1.5">
                    {stage1.nonOverrideMaxScore} max w/o overrides
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#CBD5E1]">
                    Library Risks Activated
                  </div>
                  <div
                    data-testid="activated-risks-value"
                    className="text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-white mt-2"
                  >
                    {stage1.activatedLibraryRisks}
                    <span className="text-sm font-medium text-[#94A3B8]">
                      /{stage1.totalLibraryRisks}
                    </span>
                  </div>
                  {dashboard.questionBankCount > 0 ? (
                    <div className="text-[11px] font-mono-num font-semibold text-[#E5A91A] mt-1.5">
                      + {dashboard.questionBankCount} System-Type Risks
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#94A3B8] mt-1.5">
                      + 0 System-Type Risks
                    </div>
                  )}
                </div>
              </div>

              {/* Governance Routing Directive */}
              <div className="pt-4 border-t border-white/10 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
                  Governance Routing Directive
                </div>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {stage1.governanceDirective}
                </p>
              </div>

              {/* Active Trigger Codes */}
              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
                    Active Trigger Codes
                  </span>
                  <span className="font-mono-num text-xs text-[#94A3B8]">
                    {stage1.activeTriggers.length} /{' '}
                    {stage1.allPossibleTriggers.length}
                  </span>
                </div>

                {stage1.activeTriggers.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {stage1.activeTriggers.map((trigger) => (
                      <span
                        key={trigger}
                        className="rounded px-2 py-0.5 font-mono-num text-[11px] font-semibold bg-white/10 border border-white/15 text-[#F5D680]"
                      >
                        {trigger}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    No conditional triggers active — 16 baseline ALWAYS library
                    risks apply.
                  </p>
                )}
              </div>

              {/* Bottom CTA Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onProceedToStage2}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#1B52AA] hover:bg-[#143F85] text-white rounded-lg py-2.5 px-4 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A91A]"
                >
                  <span>Proceed to Stage 2 : Detailed Risk Screening</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
