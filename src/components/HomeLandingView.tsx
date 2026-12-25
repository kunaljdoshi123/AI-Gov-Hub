import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { evaluateAssessment } from '../utils/scoringEngine';
import { createSampleAssessmentState } from '../utils/storage';
import { RISK_BAND_TOKENS } from '../utils/riskStyles';

interface HomeLandingViewProps {
  onStartAssessment: () => void;
  onExploreSample: () => void;
}

export function HomeLandingView({
  onStartAssessment,
  onExploreSample,
}: HomeLandingViewProps) {
  // Compute deterministic sample preview values directly from the scoring engine
  const samplePreview = useMemo(() => {
    const sampleState = createSampleAssessmentState();
    const evaluation = evaluateAssessment(sampleState);
    return { sampleState, evaluation };
  }, []);

  const { sampleState, evaluation } = samplePreview;
  const { metadata } = sampleState;
  const { stage1, dashboard } = evaluation;

  const confirmedToken =
    dashboard.confirmedTier !== 'Not assessed'
      ? RISK_BAND_TOKENS[dashboard.confirmedTier]
      : null;

  return (
    <main className="bg-white min-h-[calc(100vh-72px)] flex items-center">
      <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Editorial Hero Typography & Primary CTA */}
          <div className="lg:col-span-6 max-w-[560px]">
            <p className="text-sm font-semibold text-[#9A6B06]">
              AI Risk Advisor
            </p>

            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-[-0.03em] leading-[1.08] text-[#16181D]">
              Identify, score and mitigate AI risk
            </h1>

            <p className="mt-6 text-[15px] sm:text-base text-[#525866] leading-relaxed max-w-[500px]">
              Screen AI use cases against DCT-ERM-PY-001, evaluate inherent and
              residual exposure across 67+ framework risks, and confirm
              governance tiers before deployment.
            </p>

            <div className="mt-9">
              <button
                type="button"
                onClick={onStartAssessment}
                className="inline-flex items-center gap-2.5 bg-[#16181D] hover:bg-[#2B2F36] text-white rounded-lg px-6 py-3.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
              >
                <span>Start Assessment</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
              </button>
            </div>

            <p className="mt-4 text-xs sm:text-[13px] text-[#667085] leading-relaxed">
              Begin with 11 weighted Stage 1 intake questions, then score
              triggered risks in Stage 2 and track mitigations.
            </p>
          </div>

          {/* Right Column: Elevated Executive Preview Showcase Card */}
          <div className="lg:col-span-6 flex flex-col items-stretch lg:items-end">
            <div className="w-full max-w-[540px]">
              <section
                aria-label="Sample executive risk summary preview"
                className="bg-white border border-[#E4E7EC] rounded-2xl overflow-hidden shadow-[0_8px_28px_rgba(22,24,29,0.06)]"
              >
                {/* Obsidian Top Banner */}
                <div className="bg-[#16181D] text-white px-7 py-6">
                  <p className="text-xs font-semibold text-[#E9A815]">
                    Executive Risk Summary
                  </p>
                  <h2 className="text-lg sm:text-[1.18rem] font-bold text-white mt-1.5 leading-snug">
                    {metadata.useCaseName}
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {metadata.businessUnit} · {metadata.aiSystemType}
                  </p>
                </div>

                {/* 2x2 Key Metric Grid */}
                <div className="px-7 pt-6 pb-5 grid grid-cols-2 gap-x-6 gap-y-6 items-start">
                  <div>
                    <div className="text-xs text-[#667085]">
                      Applicable Risks Scored
                    </div>
                    <div className="mt-2 font-mono-num text-[1.72rem] sm:text-[1.85rem] leading-none font-bold text-[#16181D] tracking-tight">
                      {dashboard.scoredCount} / {dashboard.applicableTotal}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[#667085]">
                      Stage 1 Intake Score
                    </div>
                    <div className="mt-2 font-mono-num text-[1.72rem] sm:text-[1.85rem] leading-none font-bold text-[#1B52AA] tracking-tight">
                      {stage1.weightedScore} / {stage1.maxPossibleScore}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[#667085]">
                      Assessment Completeness
                    </div>
                    <div className="mt-2 font-mono-num text-[1.5rem] sm:text-[1.6rem] leading-none font-bold text-[#16181D] tracking-tight">
                      {dashboard.completenessPercent.toFixed(1)}%
                    </div>
                  </div>

                  <div
                    className="rounded-lg px-4 py-3 border"
                    style={{
                      backgroundColor: confirmedToken?.bgHex ?? '#F6F7F9',
                      borderColor: confirmedToken?.borderHex ?? '#E4E7EC',
                    }}
                  >
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: confirmedToken?.textHex ?? '#525866' }}
                    >
                      Confirmed Tier
                    </div>
                    <div className="text-lg font-bold text-[#16181D] mt-0.5 leading-tight">
                      {dashboard.confirmedTier}
                    </div>
                  </div>
                </div>

                {/* Hairline-Divided Executive Summary Rows */}
                <div className="mx-7 py-5 border-t border-[#EEF0F4] space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#667085]">Tier Alignment</span>
                    <span className="font-semibold text-[#157F52] text-right">
                      {dashboard.alignmentStatus} (Stage 1 &amp; 2)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#667085]">Residual Exposure</span>
                    <span className="font-mono-num font-semibold text-[#9A6B06] text-right">
                      {dashboard.residualBandCounts.Extreme} Extreme ·{' '}
                      {dashboard.residualBandCounts.High} High ·{' '}
                      {dashboard.residualBandCounts.Medium} Med
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#667085]">Mitigation Actions</span>
                    <span className="font-mono-num font-semibold text-[#16181D] text-right">
                      {dashboard.actionSummary.total} tracked actions
                    </span>
                  </div>
                </div>
              </section>

              {/* Understated Sample Caption + Optional Direct Explore Link */}
              <div className="mt-3 px-1 flex items-center justify-between gap-3 text-xs text-[#667085]">
                <span>Note, this is a sample output</span>
                <button
                  type="button"
                  onClick={onExploreSample}
                  className="font-semibold text-[#1B52AA] hover:text-[#143F85] transition-colors cursor-pointer"
                >
                  Open sample dashboard →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
