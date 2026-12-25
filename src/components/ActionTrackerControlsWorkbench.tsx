import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ListPlus,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import type {
  ActionTrackerItem,
  ControlEffectiveness,
  EvaluatedRisk,
  ImplementationStatus,
  RiskAssessmentInput,
  RiskRatingBand,
  TreatmentOption,
} from '../types/riskFramework';
import { getPriorityTextClass, RISK_BAND_TOKENS } from '../utils/riskStyles';

interface ActionTrackerControlsWorkbenchProps {
  scoredRisks: EvaluatedRisk[];
  actionTracker: ActionTrackerItem[];
  initialRiskId?: string | null;
  onUpdateRiskAssessment: (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => void;
  onCreateActionFromRisk: (risk: EvaluatedRisk) => void;
  onInspectRiskInStage2: (riskId: string) => void;
  onJumpToActionsTab: () => void;
}

type QueueBandFilter = 'All' | 'ExtremeHigh' | 'MediumLow' | 'NeedsControls';

const IMPLEMENTATION_STATUS_OPTIONS: Array<Exclude<ImplementationStatus, ''>> = [
  'Implemented',
  'Partially Implemented',
  'Planned',
  'None',
];

const EFFECTIVENESS_OPTIONS: Array<Exclude<ControlEffectiveness, ''>> = [
  'High',
  'Medium',
  'Low',
];

export function ActionTrackerControlsWorkbench({
  scoredRisks,
  actionTracker,
  initialRiskId,
  onUpdateRiskAssessment,
  onCreateActionFromRisk,
  onInspectRiskInStage2,
  onJumpToActionsTab,
}: ActionTrackerControlsWorkbenchProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [bandFilter, setBandFilter] = useState<QueueBandFilter>('All');
  const [ermFilter, setErmFilter] = useState('All');

  // Sort scored risks by highest Residual Score -> highest Inherent Score -> Risk ID
  const prioritizedRisks = useMemo(() => {
    return [...scoredRisks].sort((a, b) => {
      const resDiff = (b.residualScore ?? 0) - (a.residualScore ?? 0);
      if (resDiff !== 0) return resDiff;
      const inhDiff = (b.inherentScore ?? 0) - (a.inherentScore ?? 0);
      if (inhDiff !== 0) return inhDiff;
      return a.riskId.localeCompare(b.riskId);
    });
  }, [scoredRisks]);

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prioritizedRisks.filter((risk) => {
      if (ermFilter !== 'All' && risk.ermCategory !== ermFilter) return false;
      if (bandFilter === 'ExtremeHigh') {
        if (
          risk.residualRating !== 'Extreme' &&
          risk.residualRating !== 'High'
        ) {
          return false;
        }
      } else if (bandFilter === 'MediumLow') {
        if (
          risk.residualRating !== 'Medium' &&
          risk.residualRating !== 'Low'
        ) {
          return false;
        }
      } else if (bandFilter === 'NeedsControls') {
        const hasCtrl =
          risk.assessment.controlsApplied.trim().length > 0 &&
          risk.assessment.implementationStatus !== '' &&
          risk.assessment.implementationStatus !== 'None';
        if (hasCtrl) return false;
      }

      if (!q) return true;
      return (
        risk.riskId.toLowerCase().includes(q) ||
        risk.riskName.toLowerCase().includes(q) ||
        risk.category.toLowerCase().includes(q) ||
        risk.assessment.controlsApplied.toLowerCase().includes(q)
      );
    });
  }, [prioritizedRisks, searchQuery, bandFilter, ermFilter]);

  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(
    () => initialRiskId ?? prioritizedRisks[0]?.riskId ?? null
  );

  // Sync incoming initialRiskId intent
  useEffect(() => {
    if (initialRiskId) {
      setSearchQuery('');
      setBandFilter('All');
      setErmFilter('All');
      setSelectedRiskId(initialRiskId);
    }
  }, [initialRiskId]);

  // Keep a valid selection when list changes
  useEffect(() => {
    if (
      selectedRiskId &&
      prioritizedRisks.some((r) => r.riskId === selectedRiskId)
    ) {
      return;
    }
    setSelectedRiskId(filteredQueue[0]?.riskId ?? prioritizedRisks[0]?.riskId ?? null);
  }, [filteredQueue, prioritizedRisks, selectedRiskId]);

  const controlMap = useMemo(() => {
    const map = new Map<string, { name: string; type: string; maxEff: string }>();
    for (const c of frameworkData.controlLibrary) {
      map.set(c.controlId, {
        name: c.controlName,
        type: c.type,
        maxEff: c.maxEffectiveness,
      });
    }
    return map;
  }, []);

  const actionCountByRisk = useMemo(() => {
    const map = new Map<string, ActionTrackerItem[]>();
    for (const act of actionTracker) {
      const list = map.get(act.riskId) ?? [];
      list.push(act);
      map.set(act.riskId, list);
    }
    return map;
  }, [actionTracker]);

  const activeRisk = useMemo(() => {
    if (!selectedRiskId) return filteredQueue[0] ?? null;
    return (
      prioritizedRisks.find((r) => r.riskId === selectedRiskId) ??
      filteredQueue[0] ??
      null
    );
  }, [prioritizedRisks, filteredQueue, selectedRiskId]);

  const activeQueueIndex = useMemo(() => {
    if (!activeRisk) return -1;
    return filteredQueue.findIndex((r) => r.riskId === activeRisk.riskId);
  }, [filteredQueue, activeRisk]);

  if (scoredRisks.length === 0) {
    return (
      <section className="bg-white border border-[#E4E7EC] rounded-xl p-10 text-center space-y-3">
        <ShieldCheck
          className="w-8 h-8 text-[#98A2B3] mx-auto"
          aria-hidden={true}
        />
        <h2 className="text-base font-bold text-[#16181D]">
          No Scored Risks Ready for Control Mitigation
        </h2>
        <p className="text-sm text-[#525866] max-w-lg mx-auto leading-relaxed">
          Score Inherent Likelihood and Impact (1–5) on Stage 2 : Detailed Risk Screening
          first. Once scored, risks appear here prioritized by severity so you
          can apply DCT controls, calculate Residual Risk, and assign mitigation
          actions.
        </p>
      </section>
    );
  }

  const { scoringRules } = frameworkData;
  const linkedActions = activeRisk
    ? actionCountByRisk.get(activeRisk.riskId) ?? []
    : [];
  const residualBandDetail = activeRisk?.residualRating
    ? scoringRules.ratingBandDetails.find(
        (d) => d.band === activeRisk.residualRating
      )
    : null;
  const selectedTreatmentObj = activeRisk
    ? scoringRules.treatmentOptions.find(
        (t) => t.option === activeRisk.assessment.treatmentOption
      )
    : null;

  const handleToggleSuggestedControl = (controlId: string) => {
    if (!activeRisk) return;
    const meta = controlMap.get(controlId);
    const snippet = meta ? `${controlId} ${meta.name}` : controlId;
    const current = activeRisk.assessment.controlsApplied.trim();

    if (current.includes(controlId)) {
      // Remove matching control snippet cleanly if toggled off
      const parts = current
        .split(';')
        .map((p) => p.trim())
        .filter((p) => p.length > 0 && !p.includes(controlId));
      onUpdateRiskAssessment(activeRisk.riskId, {
        controlsApplied: parts.join('; '),
      });
      return;
    }

    const nextValue = current ? `${current}; ${snippet}` : snippet;
    onUpdateRiskAssessment(activeRisk.riskId, { controlsApplied: nextValue });
  };

  const hasPrev = activeQueueIndex > 0;
  const hasNext =
    activeQueueIndex >= 0 && activeQueueIndex < filteredQueue.length - 1;

  return (
    <div
      data-testid="section-b-workbench"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
    >
      {/* Left Queue (lg:col-span-5): Prioritized Scored Risks */}
      <section
        aria-label="Prioritized risks for control mitigation"
        className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
      >
        {/* Queue Filter Header */}
        <div className="p-4 border-b border-[#EEF0F4] space-y-3 bg-[#FAFBFD]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#16181D]">
                Prioritized Risk Queue
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Ranked highest residual exposure first. Select any risk to
                configure controls.
              </p>
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#525866] shrink-0">
              {filteredQueue.length} / {scoredRisks.length}
            </span>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden={true}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search scored risks"
              placeholder="Search Risk ID, name, or applied control..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#667085] focus:outline-none focus:border-[#1B52AA]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter queue by risk severity"
              className="inline-flex items-center p-0.5 bg-[#F2F4F7] border border-[#E4E7EC] rounded-lg gap-0.5"
            >
              {(
                [
                  { id: 'All', label: 'All' },
                  { id: 'ExtremeHigh', label: 'Extreme / High' },
                  { id: 'NeedsControls', label: 'Needs Controls' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={bandFilter === opt.id}
                  onClick={() => setBandFilter(opt.id)}
                  className={
                    bandFilter === opt.id
                      ? 'px-2.5 py-1 text-xs rounded-md bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                      : 'px-2.5 py-1 text-xs rounded-md text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter queue by ERM pillar"
              value={ermFilter}
              onChange={(e) => setErmFilter(e.target.value)}
              className="px-2.5 py-1 text-xs bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
            >
              <option value="All">All ERM Pillars</option>
              {frameworkData.lists.ermCategories.map((erm) => (
                <option key={erm} value={erm}>
                  {erm}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrollable Risk List */}
        <div className="divide-y divide-[#EEF0F4] max-h-[680px] overflow-y-auto">
          {filteredQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#667085]">
              No scored risks match your current queue filters.
            </div>
          ) : (
            filteredQueue.map((risk) => {
              const isSelected = activeRisk?.riskId === risk.riskId;
              const residualToken = risk.residualRating
                ? RISK_BAND_TOKENS[risk.residualRating as RiskRatingBand]
                : null;
              const riskActions = actionCountByRisk.get(risk.riskId) ?? [];
              const dropped =
                (risk.inherentScore ?? 0) - (risk.residualScore ?? 0);

              return (
                <button
                  key={risk.riskId}
                  type="button"
                  data-testid={`controls-queue-${risk.riskId}`}
                  onClick={() => setSelectedRiskId(risk.riskId)}
                  className={
                    isSelected
                      ? 'w-full px-4 py-3.5 text-left bg-[#EBF2FE]/70 transition-colors cursor-pointer'
                      : 'w-full px-4 py-3.5 text-left bg-white hover:bg-[#F6F7F9] transition-colors cursor-pointer'
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#667085]">
                        <span className="font-mono-num font-bold text-[#1B52AA]">
                          {risk.riskId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{risk.ermCategory}</span>
                      </div>
                      <div className="text-sm font-bold text-[#16181D] leading-snug line-clamp-1">
                        {risk.riskName}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#525866]">
                        <span
                          className={
                            risk.assessment.implementationStatus === 'Implemented'
                              ? 'font-semibold text-[#157F52]'
                              : risk.assessment.implementationStatus ===
                                  'Partially Implemented'
                                ? 'font-semibold text-[#1B52AA]'
                                : risk.assessment.implementationStatus ===
                                    'Planned'
                                  ? 'font-semibold text-[#9A6B06]'
                                  : 'text-[#98A2B3]'
                          }
                        >
                          {risk.assessment.implementationStatus ||
                            'No controls set'}
                        </span>
                        {riskActions.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num text-[#344054]">
                              {riskActions.length}{' '}
                              {riskActions.length === 1 ? 'action' : 'actions'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right compact Inherent -> Residual indicator */}
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      {residualToken && (
                        <span
                          className={`rounded px-2 py-0.5 font-mono-num text-xs font-bold ${residualToken.softSurfaceClass}`}
                        >
                          {risk.residualScore} {risk.residualRating}
                        </span>
                      )}
                      <span className="font-mono-num text-[11px] text-[#667085]">
                        Inh {risk.inherentScore}
                        {dropped > 0 && (
                          <strong className="text-[#157F52] ml-1">
                            (-{dropped})
                          </strong>
                        )}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Workbench (lg:col-span-7): Section B Controls, Residual Calculation & Treatment */}
      {activeRisk && (
        <section
          aria-label="Controls and residual risk configuration"
          data-testid="controls-workbench-panel"
          className="lg:col-span-7 lg:sticky lg:top-[88px] bg-white border border-[#E4E7EC] rounded-xl overflow-hidden"
        >
          <div className="h-[3px] w-full bg-[#1B52AA]" aria-hidden="true" />

          {/* Workbench Header */}
          <div className="px-5 py-4 border-b border-[#EEF0F4] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#667085]">
                <span className="font-mono-num font-bold text-[#1B52AA]">
                  {activeRisk.riskId}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeRisk.category}</span>
                <span aria-hidden="true">·</span>
                <span>{activeRisk.ermCategory}</span>
                {activeRisk.nistAiRmfRef && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      NIST {activeRisk.nistAiRmfRef}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectRiskInStage2(activeRisk.riskId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E4E7EC] text-xs font-semibold text-[#344054] hover:border-[#1B52AA] hover:text-[#1B52AA] transition-colors cursor-pointer"
                >
                  <span>Edit L/I Score</span>
                  <ExternalLink className="w-3 h-3" aria-hidden={true} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (hasPrev) {
                      setSelectedRiskId(filteredQueue[activeQueueIndex - 1].riskId);
                    }
                  }}
                  disabled={!hasPrev}
                  aria-label="Previous scored risk"
                  className="p-1.5 rounded-md border border-[#E4E7EC] text-[#344054] hover:border-[#1B52AA] hover:text-[#1B52AA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden={true} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (hasNext) {
                      setSelectedRiskId(filteredQueue[activeQueueIndex + 1].riskId);
                    }
                  }}
                  disabled={!hasNext}
                  aria-label="Next scored risk"
                  className="p-1.5 rounded-md border border-[#E4E7EC] text-[#344054] hover:border-[#1B52AA] hover:text-[#1B52AA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden={true} />
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#16181D] leading-snug">
                {activeRisk.riskName}
              </h2>
              <p className="text-xs text-[#525866] mt-1 leading-relaxed">
                {activeRisk.assessmentQuestion}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Obsidian Live Inherent → Residual Trajectory Anchor */}
            <div className="bg-[#1A1C21] text-white rounded-xl overflow-hidden">
              <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
              <div className="p-4 space-y-3.5">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-[11px] text-[#94A3B8]">
                      Inherent (Stage 2)
                    </div>
                    <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                      {activeRisk.inherentScore} ({activeRisk.inherentRating})
                    </div>
                    <div className="font-mono-num text-[11px] text-[#94A3B8] mt-0.5">
                      L:{activeRisk.assessment.likelihood} × I:
                      {activeRisk.assessment.impact}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#94A3B8]">
                      Residual Score
                    </div>
                    <div
                      data-testid="workbench-residual-score"
                      className="font-mono-num text-xl font-bold mt-0.5"
                      style={{
                        color:
                          activeRisk.residualRating === 'Extreme'
                            ? '#FECDCA'
                            : activeRisk.residualRating === 'High'
                              ? '#E9A815'
                              : activeRisk.residualRating === 'Medium'
                                ? '#93B4E8'
                                : '#A7F3D0',
                      }}
                    >
                      {activeRisk.residualScore} ({activeRisk.residualRating})
                    </div>
                    <div className="font-mono-num text-[11px] text-[#CBD5E1] mt-0.5">
                      Factor {activeRisk.reductionFactor.toFixed(1)}×
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#94A3B8]">
                      Action Priority
                    </div>
                    <div className="text-base font-bold text-white mt-1">
                      {activeRisk.priority ?? '—'}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-0.5">
                      DCT-ERM-PY-001
                    </div>
                  </div>
                </div>

                {/* Visual Inherent → Residual Reduction Trajectory Bar */}
                {activeRisk.inherentScore !== null &&
                  activeRisk.residualScore !== null && (
                    <div
                      data-testid="workbench-reduction-trajectory"
                      className="pt-3 border-t border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#CBD5E1] font-semibold">
                          Inherent → Residual Exposure Trajectory (0–25)
                        </span>
                        {activeRisk.inherentScore > activeRisk.residualScore ? (
                          <span className="font-mono-num font-bold text-[#6EE7B7]">
                            -{activeRisk.inherentScore - activeRisk.residualScore}{' '}
                            pts (-
                            {Math.round(
                              ((activeRisk.inherentScore -
                                activeRisk.residualScore) /
                                activeRisk.inherentScore) *
                                100
                            )}
                            %)
                          </span>
                        ) : (
                          <span className="font-mono-num text-[#94A3B8]">
                            No control reduction yet (1.0×)
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-16 text-[10px] uppercase tracking-wider text-[#94A3B8] shrink-0">
                            Inherent
                          </span>
                          <div className="flex-1 h-2 bg-white/10 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-[#94A3B8] transition-all duration-200"
                              style={{
                                width: `${Math.min(100, (activeRisk.inherentScore / 25) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="w-6 text-right font-mono-num text-[11px] text-[#CBD5E1]">
                            {activeRisk.inherentScore}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="w-16 text-[10px] uppercase tracking-wider text-[#E5A91A] font-semibold shrink-0">
                            Residual
                          </span>
                          <div className="flex-1 h-2 bg-white/10 rounded-sm overflow-hidden">
                            <div
                              className="h-full transition-[width] duration-200"
                              style={{
                                width: `${Math.min(100, (activeRisk.residualScore / 25) * 100)}%`,
                                backgroundColor:
                                  activeRisk.residualRating === 'Extreme'
                                    ? '#F04438'
                                    : activeRisk.residualRating === 'High'
                                      ? '#E5A91A'
                                      : activeRisk.residualRating === 'Medium'
                                        ? '#4B83DC'
                                        : '#15B77E',
                              }}
                            />
                          </div>
                          <span className="w-6 text-right font-mono-num text-[11px] font-bold text-white">
                            {activeRisk.residualScore}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                {residualBandDetail && (
                  <p className="text-xs text-[#CBD5E1] pt-2.5 border-t border-white/10 leading-relaxed">
                    <strong className="text-[#E5A91A]">
                      Required Response:{' '}
                    </strong>
                    {residualBandDetail.requiredResponse}
                  </p>
                )}
              </div>
            </div>

            {/* Suggested DCT Controls Quick-Toggle */}
            {activeRisk.suggestedControls.length > 0 && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#525866]">
                  DCT Framework Suggested Controls (Click to Toggle)
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeRisk.suggestedControls.map((controlId) => {
                    const meta = controlMap.get(controlId);
                    const applied =
                      activeRisk.assessment.controlsApplied.includes(controlId);
                    return (
                      <button
                        key={controlId}
                        type="button"
                        data-testid={`suggested-control-${controlId}`}
                        aria-pressed={applied}
                        onClick={() => handleToggleSuggestedControl(controlId)}
                        title={
                          meta
                            ? `${meta.name} (${meta.type} · Max ${meta.maxEff} Effectiveness)`
                            : controlId
                        }
                        className={
                          applied
                            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#EBF2FE] border border-[#1B52AA]/45 text-xs font-semibold text-[#1B52AA] cursor-pointer text-left'
                            : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-[#D0D5DD] text-xs font-semibold text-[#344054] hover:border-[#1B52AA] hover:text-[#1B52AA] transition-colors cursor-pointer text-left'
                        }
                      >
                        {applied ? (
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                        ) : (
                          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                        )}
                        <span className="font-mono-num">{controlId}</span>
                        {meta && (
                          <span className="font-medium text-[#344054]">
                            {meta.name}
                          </span>
                        )}
                        {meta && (
                          <span className="text-[11px] font-normal text-[#667085]">
                            · {meta.type}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Controls Applied Textarea */}
            <div>
              <label
                htmlFor="workbench-controls-applied"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Controls Applied
              </label>
              <textarea
                id="workbench-controls-applied"
                rows={2}
                value={activeRisk.assessment.controlsApplied}
                onChange={(e) =>
                  onUpdateRiskAssessment(activeRisk.riskId, {
                    controlsApplied: e.target.value,
                  })
                }
                placeholder="Document specific DCT controls or technical safeguards applied..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA]"
              />
            </div>

            {/* Implementation Status & Control Effectiveness */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="workbench-impl-status"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Implementation Status
                </label>
                <select
                  id="workbench-impl-status"
                  value={activeRisk.assessment.implementationStatus}
                  onChange={(e) =>
                    onUpdateRiskAssessment(activeRisk.riskId, {
                      implementationStatus: e.target
                        .value as ImplementationStatus,
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
                >
                  <option value="">Select status...</option>
                  {IMPLEMENTATION_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="workbench-ctrl-effectiveness"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
                >
                  Control Effectiveness
                </label>
                <select
                  id="workbench-ctrl-effectiveness"
                  value={activeRisk.assessment.controlEffectiveness}
                  onChange={(e) =>
                    onUpdateRiskAssessment(activeRisk.riskId, {
                      controlEffectiveness: e.target
                        .value as ControlEffectiveness,
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
                >
                  <option value="">Select effectiveness...</option>
                  {EFFECTIVENESS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Treatment Decision & Ownership */}
            <div className="pt-4 border-t border-[#EEF0F4] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#344054]">
                  Treatment Decision &amp; Ownership
                </h3>
                {activeRisk.priority && (
                  <span
                    className={`text-xs ${getPriorityTextClass(activeRisk.priority)}`}
                  >
                    Priority: {activeRisk.priority}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="workbench-treatment"
                    className="block text-xs font-semibold text-[#525866] mb-1"
                  >
                    Treatment Option
                  </label>
                  <select
                    id="workbench-treatment"
                    value={activeRisk.assessment.treatmentOption}
                    onChange={(e) =>
                      onUpdateRiskAssessment(activeRisk.riskId, {
                        treatmentOption: e.target.value as TreatmentOption,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
                  >
                    <option value="">Select...</option>
                    {scoringRules.treatmentOptions.map((opt) => (
                      <option key={opt.option} value={opt.option}>
                        {opt.option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="workbench-owner"
                    className="block text-xs font-semibold text-[#525866] mb-1"
                  >
                    Risk Owner
                  </label>
                  <input
                    id="workbench-owner"
                    type="text"
                    value={activeRisk.assessment.riskOwner}
                    onChange={(e) =>
                      onUpdateRiskAssessment(activeRisk.riskId, {
                        riskOwner: e.target.value,
                      })
                    }
                    placeholder="Named owner or team"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="workbench-target-date"
                    className="block text-xs font-semibold text-[#525866] mb-1"
                  >
                    Target Date
                  </label>
                  <input
                    id="workbench-target-date"
                    type="date"
                    value={activeRisk.assessment.targetDate}
                    onChange={(e) =>
                      onUpdateRiskAssessment(activeRisk.riskId, {
                        targetDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA]"
                  />
                </div>
              </div>

              {selectedTreatmentObj && (
                <p className="text-xs text-[#525866] bg-[#F6F7F9] border border-[#EEF0F4] rounded-md px-3 py-2">
                  <strong className="text-[#16181D]">
                    {selectedTreatmentObj.option}:
                  </strong>{' '}
                  {selectedTreatmentObj.definition}
                </p>
              )}
            </div>

            {/* Linked Mitigation Actions Bridge */}
            <div className="pt-4 border-t border-[#EEF0F4] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#525866]">
                  {linkedActions.length > 0 ? (
                    <button
                      type="button"
                      onClick={onJumpToActionsTab}
                      className="font-semibold text-[#1B52AA] hover:underline cursor-pointer"
                    >
                      {linkedActions.length} linked mitigation{' '}
                      {linkedActions.length === 1 ? 'action' : 'actions'} in
                      Action Register →
                    </button>
                  ) : (
                    <span>No mitigation deliverables logged yet for this risk.</span>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="workbench-add-action"
                  onClick={() => onCreateActionFromRisk(activeRisk)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B52AA] hover:bg-[#143F85] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ListPlus className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Log Mitigation Action</span>
                </button>
              </div>

              {linkedActions.length > 0 && (
                <div className="divide-y divide-[#EEF0F4] border border-[#E4E7EC] rounded-lg bg-[#FAFBFD]">
                  {linkedActions.map((act) => (
                    <div
                      key={act.actionId}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-num font-bold text-[#16181D] mr-2">
                          {act.actionId}
                        </span>
                        <span className="text-[#344054]">
                          {act.mitigationAction}
                        </span>
                      </div>
                      <span className="font-mono-num font-semibold text-[#1B52AA] shrink-0">
                        {act.status} · {act.percentComplete}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
