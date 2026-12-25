import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
} from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import type {
  AssessmentState,
  CustomContextRisk,
  FullAssessmentEvaluation,
  RiskAssessmentInput,
  RiskRatingBand,
} from '../types/riskFramework';
import { RISK_BAND_TOKENS } from '../utils/riskStyles';
import { getNextCustomRiskId } from '../utils/scoringEngine';
import { AddContextRiskModal } from './AddContextRiskModal';
import { Stage2InlineRiskList } from './Stage2InlineRiskList';

export type ScopeFilter = 'applicable' | 'unscored' | 'all';

export interface Stage2NavigationIntent {
  scope?: ScopeFilter;
  ermFilter?: string;
  openRiskId?: string | null;
  nonce: number;
}

interface Stage2RiskRegisterViewProps {
  state: AssessmentState;
  evaluation: FullAssessmentEvaluation;
  navigationIntent?: Stage2NavigationIntent | null;
  onUpdateRiskAssessment: (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => void;
  onAddCustomRisk: (risk: CustomContextRisk) => void;
  onDeleteCustomRisk: (riskId: string) => void;
  onConfigureControls: (riskId: string) => void;
  onNavigateToActionTracker: () => void;
}

type SourceFilter = 'All' | 'library' | 'questionBank' | 'custom';
type InherentBandFilter = 'All' | RiskRatingBand;

export function Stage2RiskRegisterView({
  state,
  evaluation,
  navigationIntent,
  onUpdateRiskAssessment,
  onAddCustomRisk,
  onDeleteCustomRisk,
  onConfigureControls,
  onNavigateToActionTracker,
}: Stage2RiskRegisterViewProps) {
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('applicable');
  const [ermFilter, setErmFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All');
  const [inherentBandFilter, setInherentBandFilter] =
    useState<InherentBandFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showScaleGuide, setShowScaleGuide] = useState(false);

  const [highlightedRiskId, setHighlightedRiskId] = useState<string | null>(
    null
  );
  const [addModalOpen, setAddModalOpen] = useState(false);

  const { allRisks, applicableRisks, dashboard } = evaluation;
  const totalAllRisks = allRisks.length;

  useEffect(() => {
    if (!navigationIntent) return;
    if (navigationIntent.scope || navigationIntent.ermFilter) {
      if (navigationIntent.scope) {
        setScopeFilter(navigationIntent.scope);
      }
      setErmFilter(navigationIntent.ermFilter ?? 'All');
      setSourceFilter('All');
      setInherentBandFilter('All');
      setSearchQuery('');
    }
    if (navigationIntent.openRiskId) {
      setHighlightedRiskId(navigationIntent.openRiskId);
      const targetId = navigationIntent.openRiskId;
      requestAnimationFrame(() => {
        const el = document.getElementById(`risk-row-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    } else if (navigationIntent.openRiskId === null) {
      setHighlightedRiskId(null);
    }
  }, [navigationIntent]);

  // ERM Pillar selector counts based on all applicable risks
  const ermPillars = frameworkData.lists.ermCategories;
  const pillarMeta = useMemo(() => {
    return ermPillars.map((pillar) => {
      const items = applicableRisks.filter((r) => r.ermCategory === pillar);
      const scored = items.filter((r) => r.isScored).length;
      return {
        pillar,
        total: items.length,
        scored,
        unscored: items.length - scored,
      };
    });
  }, [ermPillars, applicableRisks]);

  const filteredRisks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRisks.filter((risk) => {
      if (scopeFilter === 'applicable' && !risk.applicable) return false;
      if (scopeFilter === 'unscored' && (!risk.applicable || risk.isScored)) {
        return false;
      }
      if (ermFilter !== 'All' && risk.ermCategory !== ermFilter) return false;
      if (sourceFilter !== 'All' && risk.source !== sourceFilter) return false;
      if (
        inherentBandFilter !== 'All' &&
        risk.inherentRating !== inherentBandFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        risk.riskId.toLowerCase().includes(q) ||
        risk.riskName.toLowerCase().includes(q) ||
        risk.riskDescription.toLowerCase().includes(q) ||
        risk.assessmentQuestion.toLowerCase().includes(q) ||
        risk.category.toLowerCase().includes(q) ||
        risk.trigger.toLowerCase().includes(q)
      );
    });
  }, [
    allRisks,
    scopeFilter,
    ermFilter,
    sourceFilter,
    inherentBandFilter,
    searchQuery,
  ]);

  // Group filtered risks cleanly by ERM Pillar -> AI Risk Category
  const groupedPillars = useMemo(() => {
    return ermPillars
      .map((pillar) => {
        const pillarRisks = filteredRisks.filter(
          (r) => r.ermCategory === pillar
        );
        const categoryMap = new Map<string, typeof pillarRisks>();
        for (const r of pillarRisks) {
          const list = categoryMap.get(r.category) ?? [];
          list.push(r);
          categoryMap.set(r.category, list);
        }
        const categories = Array.from(categoryMap.entries()).map(
          ([categoryName, items]) => ({ categoryName, items })
        );
        const applicableCount = pillarRisks.filter((r) => r.applicable).length;
        const scoredCount = pillarRisks.filter(
          (r) => r.applicable && r.isScored
        ).length;
        return {
          pillar,
          applicableCount,
          scoredCount,
          unscoredCount: applicableCount - scoredCount,
          categories,
        };
      })
      .filter((g) => g.categories.length > 0);
  }, [ermPillars, filteredRisks]);

  const hasActiveFilters =
    ermFilter !== 'All' ||
    sourceFilter !== 'All' ||
    inherentBandFilter !== 'All' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setErmFilter('All');
    setSourceFilter('All');
    setInherentBandFilter('All');
    setSearchQuery('');
  };

  const handleJumpToNextUnscored = () => {
    const firstUnscored = applicableRisks.find((r) => !r.isScored);
    if (!firstUnscored) return;
    setScopeFilter('applicable');
    setErmFilter('All');
    setSourceFilter('All');
    setInherentBandFilter('All');
    setSearchQuery('');
    setHighlightedRiskId(firstUnscored.riskId);
    requestAnimationFrame(() => {
      const el = document.getElementById(`risk-row-${firstUnscored.riskId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const handleDeleteCustom = (riskId: string) => {
    if (highlightedRiskId === riskId) {
      setHighlightedRiskId(null);
    }
    onDeleteCustomRisk(riskId);
  };

  const nextCustomRiskId = getNextCustomRiskId(state.customContextRisks);

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
            Stage 2 · Inherent Risk Scoring
          </p>
          <h1 className="text-2xl sm:text-[1.9rem] font-bold tracking-tight text-[#16181D] mt-1">
            Stage 2 : Detailed Risk Screening
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-3xl leading-relaxed">
            Score Likelihood and Impact (1–5) directly inline for each
            applicable risk. Apply DCT controls and manage residual mitigation
            next in the Action Tracker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {dashboard.unscoredCount > 0 ? (
            <button
              type="button"
              data-testid="jump-unscored-btn"
              onClick={handleJumpToNextUnscored}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1B52AA] hover:bg-[#143F85] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Jump to Unscored ({dashboard.unscoredCount})</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateToActionTracker}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1B52AA] hover:bg-[#143F85] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Configure Controls &amp; Actions</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden={true} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Add Context Risk</span>
          </button>
        </div>
      </div>

      {/* Streamlined Progress & Inherent Exposure Strip */}
      <section
        aria-label="Inherent scoring progress"
        className="bg-white border border-[#E4E7EC] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Scoring Progress
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span
                data-testid="summary-assessed-count"
                className="font-mono-num text-lg font-bold text-[#16181D] leading-none"
              >
                {dashboard.scoredCount}
                <span className="text-sm font-medium text-[#667085]">
                  {' '}
                  /{' '}
                  <span data-testid="summary-applicable-count">
                    {dashboard.applicableTotal}
                  </span>
                </span>
              </span>
              <div className="w-28 h-2 bg-[#EEF0F4] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#1B52AA] transition-all duration-200"
                  style={{
                    width: `${Math.min(100, dashboard.completenessPercent)}%`,
                  }}
                />
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#1B52AA]">
                {dashboard.completenessPercent.toFixed(0)}%
              </span>
            </div>
          </div>

          <span
            className="hidden sm:block h-8 w-px bg-[#EEF0F4]"
            aria-hidden="true"
          />

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
              Unscored
            </div>
            <div
              data-testid="summary-unscored-count"
              className={`font-mono-num text-lg font-bold leading-tight mt-0.5 ${
                dashboard.unscoredCount > 0
                  ? 'text-[#9A6B06]'
                  : 'text-[#157F52]'
              }`}
            >
              {dashboard.unscoredCount}
            </div>
          </div>
        </div>

        {/* Clickable Inherent Rating Filter Chips + Action Tracker Handoff */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#667085] mr-1">
            Inherent:
          </span>
          {(['Extreme', 'High', 'Medium', 'Low'] as const).map((band) => {
            const token = RISK_BAND_TOKENS[band];
            const isActive = inherentBandFilter === band;
            return (
              <button
                key={band}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setInherentBandFilter(isActive ? 'All' : band)
                }
                className={`rounded-md px-2.5 py-1.5 flex items-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? `${token.softSurfaceClass} ring-2 ring-[#16181D]`
                    : `${token.softSurfaceClass} hover:opacity-90`
                }`}
              >
                <span className="text-xs font-semibold">{band}</span>
                <span className="font-mono-num text-xs font-bold">
                  {dashboard.inherentBandCounts[band]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onNavigateToActionTracker}
            className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1B52AA] hover:text-[#143F85] px-2 py-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>Controls &amp; Residual →</span>
          </button>
        </div>
      </section>

      {/* Clean ERM Pillar Tab Strip + Lightweight Controls */}
      <section
        aria-label="Filter risk register"
        className="bg-white border border-[#E4E7EC] rounded-xl p-4 space-y-3.5"
      >
        {/* ERM Pillar Tabs */}
        <div
          role="group"
          aria-label="Filter by ERM Pillar"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            aria-pressed={ermFilter === 'All'}
            onClick={() => setErmFilter('All')}
            className={
              ermFilter === 'All'
                ? 'px-3.5 py-2 rounded-lg bg-[#1A1C21] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap'
                : 'px-3.5 py-2 rounded-lg bg-[#F6F7F9] hover:bg-[#EEF0F4] text-[#344054] text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors'
            }
          >
            All Pillars{' '}
            <span className="font-mono-num opacity-80 ml-1">
              ({dashboard.applicableTotal})
            </span>
          </button>

          {pillarMeta.map((p) => {
            const active = ermFilter === p.pillar;
            return (
              <button
                key={p.pillar}
                type="button"
                data-testid={`erm-tab-${p.pillar.toLowerCase()}`}
                aria-pressed={active}
                onClick={() => setErmFilter(active ? 'All' : p.pillar)}
                className={
                  active
                    ? 'px-3.5 py-2 rounded-lg bg-[#1B52AA] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap'
                    : 'px-3.5 py-2 rounded-lg bg-[#F6F7F9] hover:bg-[#EEF0F4] text-[#344054] text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors'
                }
              >
                <span>{p.pillar}</span>
                <span
                  className={`font-mono-num text-xs ml-1.5 ${
                    active
                      ? 'text-white/90'
                      : p.unscored > 0
                        ? 'text-[#9A6B06] font-semibold'
                        : 'text-[#667085]'
                  }`}
                >
                  {p.scored}/{p.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scope, Search, Source & Collapsible Scale Guide */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#EEF0F4]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Risk scope"
              className="inline-flex items-center p-1 bg-[#F2F4F7] border border-[#E4E7EC] rounded-lg gap-0.5"
            >
              {(
                [
                  {
                    id: 'applicable',
                    label: `Applicable (${dashboard.applicableTotal})`,
                  },
                  {
                    id: 'unscored',
                    label: `Unscored (${dashboard.unscoredCount})`,
                  },
                  { id: 'all', label: `All (${totalAllRisks})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={scopeFilter === opt.id}
                  onClick={() => setScopeFilter(opt.id)}
                  className={
                    scopeFilter === opt.id
                      ? 'px-3 py-1.5 text-xs rounded-md bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                      : 'px-3 py-1.5 text-xs rounded-md text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by Risk Source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as SourceFilter)}
              className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
            >
              <option value="All">All Sources</option>
              <option value="library">Library Risks</option>
              <option value="questionBank">
                System-Type ({state.metadata.aiSystemType || '6'})
              </option>
              <option value="custom">Custom Context Risks</option>
            </select>

            <button
              type="button"
              data-testid="toggle-scale-guide"
              aria-expanded={showScaleGuide}
              onClick={() => setShowScaleGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-[#D0D5DD] bg-white hover:border-[#1B52AA] hover:text-[#1B52AA] text-[#344054] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden={true} />
              <span>1–5 Scale Guide</span>
              {showScaleGuide ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden={true} />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden={true} />
              )}
            </button>
          </div>

          <div className="flex items-center gap-3 flex-1 lg:max-w-sm">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden={true}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search risk register"
                placeholder="Search Risk ID, name, or question..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg text-[#16181D] placeholder:text-[#667085] focus:outline-none focus:border-[#1B52AA] focus:bg-white transition-colors"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#1B52AA] hover:text-[#143F85] whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Collapsible 1–5 DCT Scoring Scale Reference */}
        {showScaleGuide && (
          <div
            data-testid="scoring-scale-guide"
            className="pt-3.5 border-t border-[#EEF0F4] grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <div className="bg-[#FAFBFD] border border-[#E4E7EC] rounded-lg p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#16181D]">
                Likelihood Scale (1–5)
              </div>
              <div className="space-y-1.5 text-xs">
                {frameworkData.scoringRules.likelihoodScale.map((item) => (
                  <div key={item.score} className="flex items-baseline gap-2">
                    <span className="font-mono-num font-bold text-[#16181D] w-4 shrink-0">
                      {item.score}
                    </span>
                    <span className="font-semibold text-[#344054] w-28 shrink-0">
                      {item.label}
                    </span>
                    <span className="text-[#525866]">{item.definition}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FAFBFD] border border-[#E4E7EC] rounded-lg p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#16181D]">
                Impact Scale (1–5)
              </div>
              <div className="space-y-1.5 text-xs">
                {frameworkData.scoringRules.impactScale.map((item) => (
                  <div key={item.score} className="flex items-baseline gap-2">
                    <span className="font-mono-num font-bold text-[#16181D] w-4 shrink-0">
                      {item.score}
                    </span>
                    <span className="font-semibold text-[#344054] w-28 shrink-0">
                      {item.label}
                    </span>
                    <span className="text-[#525866]">{item.definition}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Inline Inherent Risk Scoring List (Zero Slide-Over Drawer) */}
      <Stage2InlineRiskList
        groupedPillars={groupedPillars}
        highlightedRiskId={highlightedRiskId}
        onUpdateRiskAssessment={onUpdateRiskAssessment}
        onConfigureControls={onConfigureControls}
        onDeleteCustomRisk={handleDeleteCustom}
      />

      {/* Add Context Risk Modal */}
      <AddContextRiskModal
        isOpen={addModalOpen}
        nextRiskId={nextCustomRiskId}
        onClose={() => setAddModalOpen(false)}
        onSave={(newRisk) => {
          onAddCustomRisk(newRisk);
          setHighlightedRiskId(newRisk.riskId);
        }}
      />
    </main>
  );
}
