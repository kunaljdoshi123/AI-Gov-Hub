import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { frameworkData } from '../data/frameworkData';
import type {
  AssessmentState,
  ErmCategory,
  FullAssessmentEvaluation,
  RiskRatingBand,
} from '../types/riskFramework';
import { getPriorityTextClass, RISK_BAND_TOKENS } from '../utils/riskStyles';

interface ExecutiveDashboardViewProps {
  state: AssessmentState;
  evaluation: FullAssessmentEvaluation;
  onNavigateToStage1: () => void;
  onNavigateToActions: () => void;
  onScoreMissingRisks: () => void;
  onInspectRisk: (riskId: string) => void;
  onInspectErmPillar: (ermCategory: ErmCategory) => void;
}

type ConcentrationMode = 'category' | 'erm';

interface ConcentrationDatum {
  name: string;
  shortName: string;
  Extreme: number;
  High: number;
  Medium: number;
  Low: number;
  total: number;
}

const BAND_ORDER: RiskRatingBand[] = ['Extreme', 'High', 'Medium', 'Low'];

function formatCategoryAxisLabel(label: string): string {
  const cleanMap: Record<string, string> = {
    'Reputational & Cultural': 'Reputational & Cultural',
    'Regulatory & Compliance': 'Regulatory & Compliance',
    'Security & Adversarial': 'Security & Adversarial',
    'Business & Strategic': 'Business & Strategic',
    'Ethics & Governance': 'Ethics & Governance',
    'Model Performance': 'Model Performance',
  };
  if (cleanMap[label]) return cleanMap[label];
  if (label.length <= 24) return label;
  return `${label.slice(0, 23).trimEnd()}…`;
}

function renderRightRoundedBar(band: RiskRatingBand) {
  return (props: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    fill?: string;
    payload?: ConcentrationDatum;
  }) => {
    const { x = 0, y = 0, width = 0, height = 0, fill = '#1B52AA', payload } = props;
    if (width <= 0 || height <= 0) return <g />;

    let isRightmost = band === 'Low';
    if (payload) {
      const bandIdx = BAND_ORDER.indexOf(band);
      isRightmost = BAND_ORDER.slice(bandIdx + 1).every(
        (laterBand) => (payload[laterBand] ?? 0) === 0
      );
    }

    const r = isRightmost ? Math.min(4, width / 2, height / 2) : 0;
    if (r === 0) {
      return <rect x={x} y={y} width={width} height={height} fill={fill} />;
    }

    const path = `M ${x},${y} H ${x + width - r} Q ${x + width},${y} ${x + width},${y + r} V ${y + height - r} Q ${x + width},${y + height} ${x + width - r},${y + height} H ${x} Z`;
    return <path d={path} fill={fill} />;
  };
}

function CustomConcentrationTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ConcentrationDatum }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-white border border-[#E4E7EC] rounded-[10px] shadow-[0_10px_24px_rgba(22,24,29,0.08)] p-3 min-w-[190px]">
      <div className="text-xs font-bold text-[#16181D] mb-2 leading-snug">
        {row.name}
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#525866]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B42318]" />
            Extreme
          </span>
          <span className="font-mono-num font-semibold text-[#16181D]">
            {row.Extreme}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#525866]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E5A91A]" />
            High
          </span>
          <span className="font-mono-num font-semibold text-[#16181D]">
            {row.High}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#525866]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1B52AA]" />
            Medium
          </span>
          <span className="font-mono-num font-semibold text-[#16181D]">
            {row.Medium}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#525866]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#157F52]" />
            Low
          </span>
          <span className="font-mono-num font-semibold text-[#16181D]">
            {row.Low}
          </span>
        </div>
        <div className="pt-1.5 mt-1.5 border-t border-[#EEF0F4] flex items-center justify-between gap-4">
          <span className="font-semibold text-[#344054]">Scored Total</span>
          <span className="font-mono-num font-bold text-[#16181D]">
            {row.total}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ExecutiveDashboardView({
  state,
  evaluation,
  onNavigateToStage1,
  onNavigateToActions,
  onScoreMissingRisks,
  onInspectRisk,
  onInspectErmPillar,
}: ExecutiveDashboardViewProps) {
  const [concentrationMode, setConcentrationMode] =
    useState<ConcentrationMode>('category');

  const { metadata } = state;
  const { stage1, dashboard } = evaluation;

  const extremeAndHighTotal =
    dashboard.residualBandCounts.Extreme + dashboard.residualBandCounts.High;
  const mediumAndLowTotal =
    dashboard.residualBandCounts.Medium + dashboard.residualBandCounts.Low;

  const confirmedHeroColorClass =
    dashboard.confirmedTier === 'Extreme'
      ? 'text-[#FCA5A5]'
      : dashboard.confirmedTier === 'High'
        ? 'text-[#F5D680]'
        : dashboard.confirmedTier === 'Medium'
          ? 'text-[#93C5FD]'
          : dashboard.confirmedTier === 'Low'
            ? 'text-[#6EE7B7]'
            : 'text-[#CBD5E1]';

  const alignmentFlag = useMemo(() => {
    if (dashboard.confirmedTier === 'Not assessed') {
      return {
        text: 'Complete Stage 2 to confirm tier',
        colorClass: 'text-[#CBD5E1]',
      };
    }
    if (stage1.provisionalTier === dashboard.confirmedTier) {
      return {
        text: 'ALIGNED — screening & assessment agree',
        colorClass: 'text-[#6EE7B7]',
      };
    }
    return {
      text: 'DIVERGENCE — governance review required',
      colorClass:
        dashboard.confirmedTier === 'Extreme'
          ? 'text-[#FCA5A5]'
          : 'text-[#F5D680]',
    };
  }, [dashboard.confirmedTier, stage1.provisionalTier]);

  const concentrationData: ConcentrationDatum[] = useMemo(() => {
    const source =
      concentrationMode === 'category'
        ? dashboard.byCategory
        : dashboard.byErmCategory;

    const mapped = source.map((bucket) => ({
      name: bucket.name,
      shortName:
        concentrationMode === 'erm'
          ? bucket.name
          : formatCategoryAxisLabel(bucket.name),
      Extreme: bucket.residualCounts.Extreme,
      High: bucket.residualCounts.High,
      Medium: bucket.residualCounts.Medium,
      Low: bucket.residualCounts.Low,
      total: bucket.scoredCount,
    }));

    if (concentrationMode === 'category') {
      return mapped
        .filter((d) => d.total > 0)
        .sort((a, b) => {
          if (b.Extreme !== a.Extreme) return b.Extreme - a.Extreme;
          if (b.High !== a.High) return b.High - a.High;
          if (b.total !== a.total) return b.total - a.total;
          return a.name.localeCompare(b.name);
        });
    }

    return mapped;
  }, [concentrationMode, dashboard.byCategory, dashboard.byErmCategory]);

  const chartHeight = Math.max(250, concentrationData.length * 36 + 32);

  const rollUpRules: Array<{ band: RiskRatingBand; rule: string }> = [
    {
      band: 'Extreme',
      rule: frameworkData.scoringRules.stage2Scoring.confirmedTierRollUp.Extreme,
    },
    {
      band: 'High',
      rule: frameworkData.scoringRules.stage2Scoring.confirmedTierRollUp.High,
    },
    {
      band: 'Medium',
      rule: frameworkData.scoringRules.stage2Scoring.confirmedTierRollUp.Medium,
    },
    {
      band: 'Low',
      rule: frameworkData.scoringRules.stage2Scoring.confirmedTierRollUp.Low,
    },
  ];

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5">
      {/* Page Eyebrow & Heading */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
          Executive Governance Summary · DCT-ERM-PY-001
        </p>
        <h1 className="text-2xl sm:text-[1.9rem] font-bold tracking-tight text-[#16181D] mt-1">
          AI Risk Executive Dashboard
        </h1>
      </div>

      {/* Use Case Summary Header Strip */}
      <section
        aria-label="Use case profile summary"
        className="bg-white border border-[#E4E7EC] rounded-xl p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EEF0F4]">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
              Active Use Case Assessment
            </p>
            <h2 className="text-lg font-bold text-[#16181D] mt-0.5 truncate">
              {metadata.useCaseName.trim() || 'Untitled AI Use Case'}
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              AI System Type:
            </span>
            <span className="rounded-md px-2.5 py-1 bg-[#EBF2FE] border border-[#DCE8FA] text-xs font-semibold text-[#1B52AA]">
              {metadata.aiSystemType || 'Not selected'}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-3 pt-4">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Product Owner
            </dt>
            <dd className="text-sm font-semibold text-[#16181D] mt-0.5">
              {metadata.productOwner.trim() || 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Business Unit
            </dt>
            <dd className="text-sm font-semibold text-[#16181D] mt-0.5">
              {metadata.businessUnit.trim() || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Assessor
            </dt>
            <dd className="text-sm font-semibold text-[#16181D] mt-0.5">
              {metadata.assessor.trim() || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Assessment Date
            </dt>
            <dd className="text-sm font-semibold font-mono-num text-[#16181D] mt-0.5">
              {metadata.assessmentDate || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Review Cycle
            </dt>
            <dd className="text-sm font-semibold text-[#16181D] mt-0.5">
              {metadata.reviewCycle || '—'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Deployment-Blocked Extreme Risk Governance Banner */}
      {dashboard.deploymentBlocked && (
        <div
          role="alert"
          data-testid="deployment-blocked-banner"
          className="bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="w-5 h-5 shrink-0 mt-0.5 text-[#B42318]"
              aria-hidden={true}
            />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider">
                DEPLOYMENT BLOCKED — EXTREME RESIDUAL RISK ACTIVE (DCT-ERM-PY-001 s6.4)
              </div>
              <p className="text-sm text-[#7A271A] mt-0.5 leading-relaxed">
                <strong className="font-mono-num">
                  {dashboard.residualBandCounts.Extreme}
                </strong>{' '}
                Extreme residual risk
                {dashboard.residualBandCounts.Extreme === 1 ? '' : 's'} detected.
                Deployment is prohibited until effective controls or executive
                avoidance/treatment actions bring residual exposure below Extreme.
              </p>
            </div>
          </div>
          {dashboard.top5ResidualRisks[0] && (
            <button
              type="button"
              onClick={() => onInspectRisk(dashboard.top5ResidualRisks[0].riskId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B42318] hover:bg-[#912018] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Inspect Top Extreme Risk</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
            </button>
          )}
        </div>
      )}

      {/* Top 5-Column KPI Strip */}
      <section
        aria-label="Executive key performance indicators"
        className="grid grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {/* Card 1: Obsidian Lead Anchor Card */}
        <div
          data-testid="kpi-confirmed-tier"
          className="col-span-2 lg:col-span-1 bg-[#1A1C21] text-white border border-[#1A1C21] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
                CONFIRMED TIER (STAGE 2)
              </div>
              <div
                className={`mt-2.5 text-[1.72rem] leading-none font-bold font-mono-num tracking-tight ${confirmedHeroColorClass}`}
              >
                {dashboard.confirmedTier}
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 space-y-1">
              <div className="text-xs text-[#CBD5E1]">
                Provisional (Stage 1):{' '}
                <strong className="text-white font-semibold">
                  {stage1.provisionalTier}
                </strong>
              </div>
              <div
                className={`text-[11px] font-semibold leading-snug ${alignmentFlag.colorClass}`}
              >
                {alignmentFlag.text}
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Assessed Progress */}
        <div
          data-testid="kpi-assessed-progress"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#1B52AA]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#525866]">
                Assessed Progress
              </div>
              <div className="mt-2.5 text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-[#1B52AA]">
                {dashboard.completenessPercent.toFixed(1)}%
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full bg-[#EEF0F4] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#1B52AA] transition-all duration-300"
                  style={{ width: `${Math.min(100, dashboard.completenessPercent)}%` }}
                />
              </div>
              <div className="text-xs text-[#525866] font-mono-num">
                <strong className="text-[#16181D]">{dashboard.scoredCount}</strong>
                {' / '}
                {dashboard.applicableTotal} Applicable
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Extreme & High Residual */}
        <div
          data-testid="kpi-extreme-high"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#B42318]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#525866]">
                Extreme & High Residual
              </div>
              <div
                className={`mt-2.5 text-[1.72rem] leading-none font-bold font-mono-num tracking-tight ${
                  dashboard.residualBandCounts.Extreme > 0
                    ? 'text-[#B42318]'
                    : dashboard.residualBandCounts.High > 0
                      ? 'text-[#9A6B06]'
                      : 'text-[#16181D]'
                }`}
              >
                {extremeAndHighTotal}
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono-num pt-2 border-t border-[#EEF0F4]">
              <span className="text-[#B42318] font-semibold">
                Extreme: {dashboard.residualBandCounts.Extreme}
              </span>
              <span className="text-[#D0D5DD]" aria-hidden="true">
                |
              </span>
              <span className="text-[#9A6B06] font-semibold">
                High: {dashboard.residualBandCounts.High}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Medium & Low Residual */}
        <div
          data-testid="kpi-medium-low"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#525866]">
                Medium & Low Residual
              </div>
              <div className="mt-2.5 text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-[#16181D]">
                {mediumAndLowTotal}
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono-num pt-2 border-t border-[#EEF0F4]">
              <span className="text-[#1B52AA] font-semibold">
                Medium: {dashboard.residualBandCounts.Medium}
              </span>
              <span className="text-[#D0D5DD]" aria-hidden="true">
                |
              </span>
              <span className="text-[#157F52] font-semibold">
                Low: {dashboard.residualBandCounts.Low}
              </span>
            </div>
          </div>
        </div>

        {/* Card 5: Urgent Risks + Open Mitigation Actions */}
        <div
          data-testid="kpi-urgent-actions"
          className="col-span-2 lg:col-span-1 bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#16181D]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#525866]">
                Urgent Risks & Open Actions
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span
                  className={`text-[1.72rem] leading-none font-bold font-mono-num tracking-tight ${
                    dashboard.urgentRiskCount > 0
                      ? 'text-[#B42318]'
                      : 'text-[#16181D]'
                  }`}
                >
                  {dashboard.urgentRiskCount}
                </span>
                <span className="text-xs font-semibold text-[#525866]">
                  Urgent Risks
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-[#EEF0F4] flex items-center justify-between gap-2 text-xs">
              <span className="text-[#525866]">
                Open Actions:{' '}
                <strong className="font-mono-num text-[#16181D]">
                  {dashboard.actionSummary.open}
                </strong>
              </span>
              <button
                type="button"
                onClick={onNavigateToActions}
                className="font-semibold text-[#1B52AA] hover:text-[#143F85] cursor-pointer"
              >
                Tracker →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Assessment Completeness Gate Banner */}
      {dashboard.applicableTotal === 0 ? (
        <div
          data-testid="completeness-banner-empty"
          className="bg-white border border-[#E4E7EC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <Info
              className="w-5 h-5 text-[#1B52AA] shrink-0 mt-0.5"
              aria-hidden={true}
            />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#16181D]">
                NO APPLICABLE RISKS ACTIVATED
              </div>
              <p className="text-sm text-[#525866] mt-0.5">
                Complete Stage 1 Intake Screening and select an AI System Type
                to activate conditional risks and populate the assessment
                register.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToStage1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>Open Stage 1 Screening</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
          </button>
        </div>
      ) : dashboard.unscoredCount > 0 ? (
        <div
          data-testid="completeness-banner-incomplete"
          className="bg-[#FDF3D7] border border-[#F5D680] text-[#9A6B06] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-[#9A6B06] shrink-0 mt-0.5"
              aria-hidden={true}
            />
            <p className="text-sm font-medium leading-relaxed">
              <strong className="font-bold">INCOMPLETE —</strong>{' '}
              <span className="font-mono-num font-bold">
                {dashboard.unscoredCount}
              </span>{' '}
              applicable risk(s) have no Likelihood/Impact score and are
              excluded from residual counts and Confirmed Tier.
              Do not sign off until complete.
            </p>
          </div>
          <button
            type="button"
            onClick={onScoreMissingRisks}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>Score Missing Risks →</span>
          </button>
        </div>
      ) : (
        <div
          data-testid="completeness-banner-complete"
          className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#157F52] rounded-xl p-4 flex items-center gap-3"
        >
          <CheckCircle2
            className="w-5 h-5 text-[#157F52] shrink-0"
            aria-hidden={true}
          />
          <p className="text-sm font-medium">
            <strong className="font-bold">ASSESSMENT COMPLETE —</strong> every
            applicable risk has a Likelihood and Impact score.
          </p>
        </div>
      )}

      {/* Before vs. After Controls Exposure Impact & Governance Sign-Off */}
      {dashboard.scoredCount > 0 && (() => {
        const effectiveTier: RiskRatingBand =
          dashboard.confirmedTier === 'Not assessed'
            ? stage1.provisionalTier
            : dashboard.confirmedTier;
        const directive =
          frameworkData.scoringRules.stage1ProvisionalTier.governanceDirectives[
            effectiveTier
          ];
        const tierBorderColor =
          effectiveTier === 'Extreme'
            ? '#B42318'
            : effectiveTier === 'High'
              ? '#E5A91A'
              : effectiveTier === 'Medium'
                ? '#1B52AA'
                : '#157F52';

        return (
          <section
            aria-label="Controls exposure reduction and governance sign-off"
            data-testid="dashboard-control-impact"
            className="bg-white border border-[#E4E7EC] rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
          >
            {/* Left: Inherent → Residual Compression + Band Shifts */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
                    CONTROLS EFFECTIVENESS · INHERENT VS. RESIDUAL
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#525866]">
                      Avg Risk Score:
                    </span>
                    <span className="font-mono-num text-lg font-bold text-[#344054]">
                      {dashboard.controlImpact.avgInherentScore.toFixed(1)}
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#98A2B3]"
                      aria-hidden={true}
                    />
                    <span className="font-mono-num text-lg font-bold text-[#1B52AA]">
                      {dashboard.controlImpact.avgResidualScore.toFixed(1)}
                    </span>
                    {dashboard.controlImpact.exposureReductionPercent > 0 ? (
                      <span className="rounded px-2 py-0.5 bg-[#ECFDF5] border border-[#A7F3D0] font-mono-num text-xs font-bold text-[#157F52]">
                        -{dashboard.controlImpact.exposureReductionPercent.toFixed(1)}%
                        Exposure Reduction
                      </span>
                    ) : (
                      <span className="rounded px-2 py-0.5 bg-[#F6F7F9] border border-[#E4E7EC] font-mono-num text-xs font-semibold text-[#525866]">
                        0.0% Control Reduction
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-xs text-[#525866]">
                  <strong className="font-mono-num text-[#16181D]">
                    {dashboard.controlImpact.risksReducedCount}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-mono-num text-[#16181D]">
                    {dashboard.scoredCount}
                  </strong>{' '}
                  scored risks mitigated by controls
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {BAND_ORDER.map((band) => {
                  const token = RISK_BAND_TOKENS[band];
                  const before = dashboard.inherentBandCounts[band];
                  const after = dashboard.residualBandCounts[band];
                  const delta = after - before;
                  return (
                    <div
                      key={band}
                      className="rounded-lg border border-[#E4E7EC] bg-[#FAFBFD] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${token.softSurfaceClass}`}
                        >
                          {band}
                        </span>
                        {delta !== 0 && (
                          <span
                            className={`font-mono-num text-[11px] font-bold ${
                              band === 'Extreme' || band === 'High'
                                ? delta < 0
                                  ? 'text-[#157F52]'
                                  : 'text-[#B42318]'
                                : 'text-[#525866]'
                            }`}
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 font-mono-num text-sm font-bold text-[#16181D] flex items-center gap-1.5">
                        <span className="text-[#667085]">{before}</span>
                        <ArrowRight
                          className="w-3 h-3 text-[#98A2B3]"
                          aria-hidden={true}
                        />
                        <span>{after}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Active Governance Sign-Off Directive */}
            <div
              className="lg:col-span-5 bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg p-4 space-y-1.5"
              style={{ borderLeftWidth: '3px', borderLeftColor: tierBorderColor }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#344054]">
                  Active Governance Routing
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-bold ${RISK_BAND_TOKENS[effectiveTier].softSurfaceClass}`}
                >
                  {effectiveTier} Tier
                </span>
              </div>
              <p className="text-xs text-[#344054] leading-relaxed">
                {directive}
              </p>
            </div>
          </section>
        );
      })()}

      {/* 12-Column Asymmetric Split: Top 5 Residual Risks + Residual Concentration Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (lg:col-span-7): Top 5 Residual Risks */}
        <section
          aria-label="Top 5 Residual Risks"
          className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#EEF0F4] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#16181D]">
                Top 5 Residual Risks
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Ranked strictly by highest Residual Score (ties broken by lowest
                Risk ID). Click any row to assess.
              </p>
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#525866] shrink-0">
              {dashboard.top5ResidualRisks.length} / 5
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#1A1C21] text-white text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4 whitespace-nowrap">Rank</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Risk ID</th>
                  <th className="py-3.5 px-4">Risk Name</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">
                    Residual
                  </th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">
                    Rating
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {dashboard.top5ResidualRisks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 px-5 text-center text-sm text-[#667085]"
                    >
                      No applicable risks have been scored yet. Score risks in
                      Stage 2 to populate the Top 5 table.
                    </td>
                  </tr>
                ) : (
                  dashboard.top5ResidualRisks.map((risk, index) => {
                    const ratingToken = risk.residualRating
                      ? RISK_BAND_TOKENS[risk.residualRating]
                      : null;

                    return (
                      <tr
                        key={risk.riskId}
                        onClick={() => onInspectRisk(risk.riskId)}
                        className="hover:bg-[#F6F7F9]/90 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono-num font-bold text-xs text-[#525866] whitespace-nowrap">
                          #{index + 1}
                        </td>
                        <td className="py-3.5 px-4 font-mono-num font-semibold text-xs text-[#1B52AA] whitespace-nowrap">
                          {risk.riskId}
                        </td>
                        <td className="py-3.5 px-4 min-w-[200px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectRisk(risk.riskId);
                            }}
                            className="text-left font-semibold text-[#16181D] hover:text-[#1B52AA] transition-colors cursor-pointer"
                          >
                            {risk.riskName}
                          </button>
                          <div className="text-xs text-[#667085] mt-0.5">
                            {risk.category} · {risk.ermCategory}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#16181D] whitespace-nowrap">
                          {risk.residualScore}
                        </td>
                        <td
                          className={
                            ratingToken
                              ? `py-3.5 px-4 text-center text-xs font-semibold whitespace-nowrap border-x border-white/60 ${ratingToken.softSurfaceClass}`
                              : 'py-3.5 px-4 text-center text-xs text-[#667085]'
                          }
                        >
                          {risk.residualRating ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {risk.priority ? (
                            <span
                              className={
                                risk.priority === 'Standard'
                                  ? 'text-xs font-semibold text-[#525866]'
                                  : `text-xs ${getPriorityTextClass(risk.priority)}`
                              }
                            >
                              {risk.priority}
                            </span>
                          ) : (
                            <span className="text-xs text-[#98A2B3]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right (lg:col-span-5): Residual Risk Concentration Recharts Horizontal Stacked Bar */}
        <section
          aria-label="Residual Risk Concentration"
          className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#16181D]">
                Residual Risk Concentration
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Distribution of scored applicable risks by residual rating band.
              </p>
            </div>

            <div
              role="group"
              aria-label="Concentration grouping"
              className="inline-flex items-center p-1 bg-[#F2F4F7] border border-[#E4E7EC] rounded-lg gap-1 self-start shrink-0"
            >
              <button
                type="button"
                aria-pressed={concentrationMode === 'category'}
                onClick={() => setConcentrationMode('category')}
                className={
                  concentrationMode === 'category'
                    ? 'px-2.5 py-1 text-xs rounded-md bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                    : 'px-2.5 py-1 text-xs rounded-md text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
                }
              >
                By AI Risk Category
              </button>
              <button
                type="button"
                aria-pressed={concentrationMode === 'erm'}
                onClick={() => setConcentrationMode('erm')}
                className={
                  concentrationMode === 'erm'
                    ? 'px-2.5 py-1 text-xs rounded-md bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                    : 'px-2.5 py-1 text-xs rounded-md text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
                }
              >
                By ERM Category
              </button>
            </div>
          </div>

          {/* Inline Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#525866]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B42318]" />
              Extreme
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E5A91A]" />
              High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1B52AA]" />
              Medium
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#157F52]" />
              Low
            </span>
          </div>

          {dashboard.scoredCount === 0 ? (
            <div className="py-12 text-center text-sm text-[#667085] border border-dashed border-[#E4E7EC] rounded-lg bg-[#F6F7F9]/50">
              Score risks in Stage 2 to visualize residual concentration across
              categories.
            </div>
          ) : (
            <div className="w-full" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={concentrationData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  barSize={18}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#EEF0F4"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: '#667085',
                      fontSize: 11,
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={concentrationMode === 'erm' ? 98 : 158}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tick={{ fill: '#344054', fontSize: 11.5 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F6F7F9' }}
                    content={<CustomConcentrationTooltip />}
                  />
                  <Bar
                    dataKey="Extreme"
                    stackId="residual"
                    fill="#B42318"
                    isAnimationActive={false}
                    shape={renderRightRoundedBar('Extreme')}
                  />
                  <Bar
                    dataKey="High"
                    stackId="residual"
                    fill="#E5A91A"
                    isAnimationActive={false}
                    shape={renderRightRoundedBar('High')}
                  />
                  <Bar
                    dataKey="Medium"
                    stackId="residual"
                    fill="#1B52AA"
                    isAnimationActive={false}
                    shape={renderRightRoundedBar('Medium')}
                  />
                  <Bar
                    dataKey="Low"
                    stackId="residual"
                    fill="#157F52"
                    isAnimationActive={false}
                    shape={renderRightRoundedBar('Low')}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* 5-Pillar ERM Executive Readiness Drill-Down */}
      <section
        aria-label="5-Pillar ERM Executive Readiness"
        data-testid="dashboard-erm-readiness"
        className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
              ENTERPRISE RISK READINESS · 5 ERM PILLARS
            </p>
            <h2 className="text-base font-bold text-[#16181D] mt-0.5">
              Executive Exposure by ERM Domain
            </h2>
          </div>
          <span className="text-xs text-[#667085]">
            Click any pillar to drill directly into Stage 2 : Detailed Risk Screening
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {dashboard.byErmCategory.map((bucket) => {
            const peakBand: RiskRatingBand | null =
              bucket.residualCounts.Extreme > 0
                ? 'Extreme'
                : bucket.residualCounts.High > 0
                  ? 'High'
                  : bucket.residualCounts.Medium > 0
                    ? 'Medium'
                    : bucket.residualCounts.Low > 0
                      ? 'Low'
                      : null;

            const topBarColor =
              peakBand === 'Extreme'
                ? '#B42318'
                : peakBand === 'High'
                  ? '#E5A91A'
                  : peakBand === 'Medium'
                    ? '#1B52AA'
                    : peakBand === 'Low'
                      ? '#157F52'
                      : '#D0D5DD';

            const pct =
              bucket.applicableCount > 0
                ? Math.round((bucket.scoredCount / bucket.applicableCount) * 100)
                : 0;

            return (
              <button
                key={bucket.name}
                type="button"
                data-testid={`dashboard-erm-card-${bucket.name.toLowerCase()}`}
                onClick={() => onInspectErmPillar(bucket.name as ErmCategory)}
                className="group bg-[#FAFBFD] hover:bg-white border border-[#E4E7EC] hover:border-[#1B52AA] rounded-xl overflow-hidden text-left transition-colors cursor-pointer flex flex-col"
              >
                <div
                  className="h-[3px] w-full"
                  style={{ backgroundColor: topBarColor }}
                  aria-hidden="true"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-[#16181D] group-hover:text-[#1B52AA] transition-colors">
                      {bucket.name}
                    </span>
                    {peakBand ? (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${RISK_BAND_TOKENS[peakBand].softSurfaceClass}`}
                      >
                        {peakBand}
                      </span>
                    ) : (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-[#E4E7EC] text-[#667085] shrink-0">
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full bg-[#EEF0F4] rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-[#1B52AA]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#525866]">
                      <span>
                        <strong className="text-[#16181D]">
                          {bucket.scoredCount}
                        </strong>
                        /{bucket.applicableCount} scored
                      </span>
                      <span>Max {bucket.maxResidualScore || '—'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#EEF0F4] flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2 font-mono-num">
                      {bucket.residualCounts.Extreme > 0 && (
                        <span className="font-bold text-[#B42318]">
                          E:{bucket.residualCounts.Extreme}
                        </span>
                      )}
                      {bucket.residualCounts.High > 0 && (
                        <span className="font-bold text-[#9A6B06]">
                          H:{bucket.residualCounts.High}
                        </span>
                      )}
                      {bucket.residualCounts.Medium > 0 && (
                        <span className="font-semibold text-[#1B52AA]">
                          M:{bucket.residualCounts.Medium}
                        </span>
                      )}
                      {bucket.residualCounts.Low > 0 && (
                        <span className="font-semibold text-[#157F52]">
                          L:{bucket.residualCounts.Low}
                        </span>
                      )}
                      {bucket.scoredCount === 0 && (
                        <span className="text-[#98A2B3]">No scores yet</span>
                      )}
                    </div>
                    <span className="font-semibold text-[#1B52AA] inline-flex items-center gap-0.5 shrink-0">
                      Drill in
                      <ArrowRight className="w-3 h-3" aria-hidden={true} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Tier Roll-Up Rules Reference Strip */}
      <section
        aria-label="Confirmed tier roll-up rules reference"
        className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
              CONFIRMED TIER ROLL-UP RULES · DCT-ERM-PY-001
            </p>
            <h2 className="text-sm font-bold text-[#16181D] mt-0.5">
              Deterministic Portfolio Classification Criteria
            </h2>
          </div>
          <span className="text-xs font-mono-num text-[#667085]">
            Active Tier:{' '}
            <strong className="text-[#16181D]">{dashboard.confirmedTier}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {rollUpRules.map(({ band, rule }) => {
            const token = RISK_BAND_TOKENS[band];
            const isCurrent = dashboard.confirmedTier === band;
            return (
              <div
                key={band}
                className={
                  isCurrent
                    ? `rounded-lg p-3.5 border-2 border-[#16181D] bg-[#F6F7F9]`
                    : 'rounded-lg p-3.5 border border-[#E4E7EC] bg-white'
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${token.softSurfaceClass}`}
                  >
                    {band}
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#16181D]">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#344054] mt-2 leading-relaxed">
                  {rule}
                </p>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#EEF0F4] text-xs text-[#525866] leading-relaxed">
          <strong className="text-[#16181D]">Governance Principle:</strong>{' '}
          Severity is never averaged away by volume — a single Extreme residual
          risk sets the entire use case to Extreme and blocks deployment until
          treated (DCT-ERM-PY-001 s6.4).
        </div>
      </section>
    </main>
  );
}
