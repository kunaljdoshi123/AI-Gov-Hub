import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Info,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import type {
  EvaluatedRisk,
  RiskAssessmentInput,
} from '../types/riskFramework';
import { RISK_BAND_TOKENS } from '../utils/riskStyles';

interface Stage2InlineRiskListProps {
  groupedPillars: Array<{
    pillar: string;
    applicableCount: number;
    scoredCount: number;
    unscoredCount: number;
    categories: Array<{
      categoryName: string;
      items: EvaluatedRisk[];
    }>;
  }>;
  highlightedRiskId: string | null;
  onUpdateRiskAssessment: (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => void;
  onConfigureControls: (riskId: string) => void;
  onDeleteCustomRisk: (riskId: string) => void;
}

const LIKELIHOOD_SHORT: Record<number, string> = {
  1: 'Rare',
  2: 'Unlikely',
  3: 'Possible',
  4: 'Likely',
  5: 'Almost Certain',
};

const IMPACT_SHORT: Record<number, string> = {
  1: 'Insignificant',
  2: 'Low',
  3: 'Moderate',
  4: 'High',
  5: 'Extreme',
};

const LIKELIHOOD_MAP = new Map(
  frameworkData.scoringRules.likelihoodScale.map((s) => [s.score, s])
);
const IMPACT_MAP = new Map(
  frameworkData.scoringRules.impactScale.map((s) => [s.score, s])
);

interface InlineRiskRowProps {
  risk: EvaluatedRisk;
  isHighlighted: boolean;
  onUpdateRiskAssessment: (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => void;
  onConfigureControls: (riskId: string) => void;
  onDeleteCustomRisk: (riskId: string) => void;
}

function InlineRiskRow({
  risk,
  isHighlighted,
  onUpdateRiskAssessment,
  onConfigureControls,
  onDeleteCustomRisk,
}: InlineRiskRowProps) {
  const [detailsOpen, setDetailsOpen] = useState(isHighlighted);

  const { assessment } = risk;
  const inherentToken = risk.inherentRating
    ? RISK_BAND_TOKENS[risk.inherentRating]
    : null;
  const residualToken = risk.residualRating
    ? RISK_BAND_TOKENS[risk.residualRating]
    : null;

  const sourceLabel =
    risk.source === 'library'
      ? 'Library'
      : risk.source === 'questionBank'
        ? 'System-Type'
        : 'Custom';

  const handleSelectLikelihood = (score: number) => {
    onUpdateRiskAssessment(risk.riskId, { likelihood: score });
  };

  const handleSelectImpact = (score: number) => {
    onUpdateRiskAssessment(risk.riskId, { impact: score });
  };

  const hasControls =
    assessment.controlsApplied.trim().length > 0 ||
    assessment.implementationStatus !== '';

  return (
    <div
      id={`risk-row-${risk.riskId}`}
      data-testid={`risk-row-${risk.riskId}`}
      className={
        !risk.applicable
          ? 'px-5 py-4 bg-[#F6F7F9]/60 opacity-60'
          : isHighlighted
            ? 'px-5 py-4 bg-[#EBF2FE]/35 ring-1 ring-inset ring-[#1B52AA]/40 transition-colors'
            : 'px-5 py-4 bg-white hover:bg-[#FAFBFD] transition-colors'
      }
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Left: Clean Risk Metadata, Title & Assessment Question */}
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Quiet unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#667085]">
            <span
              className={
                risk.applicable
                  ? 'font-mono-num font-bold text-[#1B52AA]'
                  : 'font-mono-num font-semibold text-[#98A2B3]'
              }
            >
              {risk.riskId}
            </span>
            <span aria-hidden="true">·</span>
            <span>{sourceLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[#525866]">
              {risk.applicable ? risk.trigger : 'Excluded by Stage 1'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{risk.stage}</span>
          </div>

          {/* Risk Name + Expand Details */}
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={
                risk.applicable
                  ? 'text-[15px] font-bold text-[#16181D] leading-snug'
                  : 'text-[15px] font-semibold text-[#667085] leading-snug'
              }
            >
              {risk.riskName}
            </h3>
            <button
              type="button"
              onClick={() => setDetailsOpen((prev) => !prev)}
              aria-expanded={detailsOpen}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#667085] hover:text-[#1B52AA] transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" aria-hidden={true} />
              <span>{detailsOpen ? 'Hide context' : 'Context'}</span>
            </button>
            {risk.source === 'custom' && (
              <button
                type="button"
                aria-label={`Delete custom risk ${risk.riskId}`}
                onClick={() => onDeleteCustomRisk(risk.riskId)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#98A2B3] hover:text-[#B42318] transition-colors cursor-pointer ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Delete</span>
              </button>
            )}
          </div>

          {/* Plain-English Assessment Question */}
          <p className="text-[13.5px] text-[#344054] leading-relaxed max-w-3xl">
            {risk.assessmentQuestion}
          </p>

          {/* Optional Expandable Context Details */}
          {detailsOpen && (
            <div className="mt-2 pt-2.5 border-t border-[#EEF0F4] text-xs text-[#525866] space-y-1.5 max-w-3xl">
              <p className="leading-relaxed">
                <strong className="text-[#16181D]">Risk Description:</strong>{' '}
                {risk.riskDescription}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#667085]">
                {risk.dctTrustControlId && (
                  <span className="font-mono-num">
                    DCT Control Ref: {risk.dctTrustControlId}
                  </span>
                )}
                {risk.nistAiRmfRef && (
                  <span className="font-mono-num">
                    NIST AI RMF: {risk.nistAiRmfRef}
                  </span>
                )}
                {risk.suggestedControls.length > 0 && (
                  <span className="font-mono-num">
                    Suggested Controls: {risk.suggestedControls.join(', ')}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Inline Section 1 (Inherent Scoring: Likelihood 1-5 + Impact 1-5 + Live Score) */}
        {risk.applicable ? (
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0 pt-2 xl:pt-0 border-t xl:border-t-0 border-[#EEF0F4]">
            {/* Likelihood 1-5 inline selector */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#525866]">
                  Likelihood
                </span>
                <span className="text-[11px] font-medium text-[#667085] truncate max-w-[92px]">
                  {assessment.likelihood
                    ? LIKELIHOOD_SHORT[assessment.likelihood]
                    : 'Select 1–5'}
                </span>
              </div>
              <div
                role="group"
                aria-label={`Likelihood score for ${risk.riskId}`}
                className="inline-flex items-center gap-1"
              >
                {[1, 2, 3, 4, 5].map((score) => {
                  const active = assessment.likelihood === score;
                  const meta = LIKELIHOOD_MAP.get(score);
                  return (
                    <button
                      key={score}
                      type="button"
                      data-testid={`likelihood-${risk.riskId}-${score}`}
                      aria-pressed={active}
                      title={
                        meta
                          ? `Likelihood ${score} (${meta.label}): ${meta.definition}`
                          : `Likelihood ${score}`
                      }
                      onClick={() => handleSelectLikelihood(score)}
                      className={
                        active
                          ? 'w-9 h-9 rounded-lg bg-[#1A1C21] text-white font-mono-num text-xs font-bold border border-[#1A1C21] transition-colors cursor-pointer'
                          : 'w-9 h-9 rounded-lg bg-white text-[#344054] font-mono-num text-xs font-semibold border border-[#D0D5DD] hover:border-[#1B52AA] hover:text-[#1B52AA] hover:bg-[#EBF2FE]/40 transition-colors cursor-pointer'
                      }
                    >
                      {score}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Impact 1-5 inline selector */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#525866]">
                  Impact
                </span>
                <span className="text-[11px] font-medium text-[#667085] truncate max-w-[92px]">
                  {assessment.impact
                    ? IMPACT_SHORT[assessment.impact]
                    : 'Select 1–5'}
                </span>
              </div>
              <div
                role="group"
                aria-label={`Impact score for ${risk.riskId}`}
                className="inline-flex items-center gap-1"
              >
                {[1, 2, 3, 4, 5].map((score) => {
                  const active = assessment.impact === score;
                  const meta = IMPACT_MAP.get(score);
                  return (
                    <button
                      key={score}
                      type="button"
                      data-testid={`impact-${risk.riskId}-${score}`}
                      aria-pressed={active}
                      title={
                        meta
                          ? `Impact ${score} (${meta.label}): ${meta.definition}`
                          : `Impact ${score}`
                      }
                      onClick={() => handleSelectImpact(score)}
                      className={
                        active
                          ? 'w-9 h-9 rounded-lg bg-[#1A1C21] text-white font-mono-num text-xs font-bold border border-[#1A1C21] transition-colors cursor-pointer'
                          : 'w-9 h-9 rounded-lg bg-white text-[#344054] font-mono-num text-xs font-semibold border border-[#D0D5DD] hover:border-[#1B52AA] hover:text-[#1B52AA] hover:bg-[#EBF2FE]/40 transition-colors cursor-pointer'
                      }
                    >
                      {score}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Inherent Result + Action Tracker Controls Bridge */}
            <div className="w-[144px] shrink-0 flex flex-col items-end justify-center gap-1.5 pl-2 sm:border-l border-[#EEF0F4]">
              {risk.isScored && inherentToken ? (
                <>
                  <div
                    data-testid={`inherent-result-${risk.riskId}`}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-center ${inherentToken.softSurfaceClass}`}
                  >
                    <div className="font-mono-num text-sm font-bold leading-tight">
                      {risk.inherentScore} · {risk.inherentRating}
                    </div>
                    <div className="text-[10px] font-medium opacity-80 leading-tight mt-0.5">
                      Inherent Risk
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid={`controls-link-${risk.riskId}`}
                    onClick={() => onConfigureControls(risk.riskId)}
                    className="w-full inline-flex items-center justify-between gap-1 text-[11px] font-semibold text-[#1B52AA] hover:text-[#143F85] px-1 py-0.5 cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      {hasControls && residualToken ? (
                        <>
                          <ShieldCheck
                            className="w-3 h-3 text-[#157F52] shrink-0"
                            aria-hidden={true}
                          />
                          <span className="font-mono-num text-[#344054]">
                            Res: {risk.residualScore} {risk.residualRating}
                          </span>
                        </>
                      ) : (
                        <span>Add controls</span>
                      )}
                    </span>
                    <ArrowRight className="w-3 h-3 shrink-0" aria-hidden={true} />
                  </button>
                </>
              ) : (
                <div
                  data-testid={`inherent-result-${risk.riskId}`}
                  className="w-full rounded-lg border border-dashed border-[#D0D5DD] bg-[#FAFBFD] px-2.5 py-2.5 text-center"
                >
                  <div className="text-xs font-semibold text-[#9A6B06]">
                    Unscored
                  </div>
                  <div className="text-[10px] text-[#667085] mt-0.5">
                    Pick L &amp; I (1–5)
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-xs font-medium text-[#98A2B3] shrink-0">
            Not triggered in Stage 1
          </div>
        )}
      </div>
    </div>
  );
}

export function Stage2InlineRiskList({
  groupedPillars,
  highlightedRiskId,
  onUpdateRiskAssessment,
  onConfigureControls,
  onDeleteCustomRisk,
}: Stage2InlineRiskListProps) {
  const [collapsedPillars, setCollapsedPillars] = useState<
    Record<string, boolean>
  >({});

  if (groupedPillars.length === 0) {
    return (
      <section className="bg-white border border-[#E4E7EC] rounded-xl py-12 px-5 text-center text-sm text-[#667085]">
        No risks match your current filters.
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {groupedPillars.map((group) => {
        const isCollapsed = Boolean(collapsedPillars[group.pillar]);
        return (
          <section
            key={group.pillar}
            aria-label={`${group.pillar} ERM Pillar risks`}
            className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden"
          >
            {/* Pillar Header */}
            <button
              type="button"
              onClick={() =>
                setCollapsedPillars((prev) => ({
                  ...prev,
                  [group.pillar]: !prev[group.pillar],
                }))
              }
              aria-expanded={!isCollapsed}
              className="w-full px-5 py-3.5 bg-[#FAFBFD] hover:bg-[#F2F4F7]/70 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                {isCollapsed ? (
                  <ChevronRight
                    className="w-4 h-4 text-[#525866]"
                    aria-hidden={true}
                  />
                ) : (
                  <ChevronDown
                    className="w-4 h-4 text-[#525866]"
                    aria-hidden={true}
                  />
                )}
                <h2 className="text-base font-bold text-[#16181D]">
                  {group.pillar} Risk Pillar
                </h2>
                <span className="text-xs text-[#667085] font-mono-num">
                  {group.scoredCount}/{group.applicableCount} scored
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs">
                {group.unscoredCount > 0 ? (
                  <span className="font-mono-num font-semibold text-[#9A6B06]">
                    {group.unscoredCount} unscored remaining
                  </span>
                ) : group.applicableCount > 0 ? (
                  <span className="font-semibold text-[#157F52]">
                    All scored
                  </span>
                ) : null}
              </div>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-[#E4E7EC]">
                {group.categories.map((cat) => (
                  <div key={cat.categoryName}>
                    <div className="px-5 py-2 bg-[#F6F7F9] border-b border-[#EEF0F4] flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#344054]">
                        {cat.categoryName}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#667085]">
                        {cat.items.length}{' '}
                        {cat.items.length === 1 ? 'risk' : 'risks'}
                      </span>
                    </div>
                    <div className="divide-y divide-[#EEF0F4]">
                      {cat.items.map((risk) => (
                        <InlineRiskRow
                          key={risk.riskId}
                          risk={risk}
                          isHighlighted={highlightedRiskId === risk.riskId}
                          onUpdateRiskAssessment={onUpdateRiskAssessment}
                          onConfigureControls={onConfigureControls}
                          onDeleteCustomRisk={onDeleteCustomRisk}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
