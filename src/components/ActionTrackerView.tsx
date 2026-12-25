import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  ActionPriority,
  ActionStatus,
  ActionTrackerItem,
  AssessmentState,
  EvaluatedRisk,
  FullAssessmentEvaluation,
  RiskAssessmentInput,
} from '../types/riskFramework';
import { getPriorityTextClass } from '../utils/riskStyles';
import {
  getNextActionId,
  getTodayIsoDate,
  isActionOverdue,
} from '../utils/scoringEngine';
import { ActionTrackerControlsWorkbench } from './ActionTrackerControlsWorkbench';
import { ActionTrackerModal } from './ActionTrackerModal';

export type ActionTrackerTab = 'controls' | 'actions';

export interface ActionTrackerNavigationIntent {
  tab?: ActionTrackerTab;
  riskId?: string | null;
  nonce: number;
}

interface ActionTrackerViewProps {
  state: AssessmentState;
  evaluation: FullAssessmentEvaluation;
  navigationIntent?: ActionTrackerNavigationIntent | null;
  onUpdateRiskAssessment: (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => void;
  onCreateActionFromRisk: (risk: EvaluatedRisk) => void;
  onAddAction: (action: ActionTrackerItem) => void;
  onUpdateAction: (action: ActionTrackerItem) => void;
  onDeleteAction: (actionId: string) => void;
  onInspectRisk: (riskId: string) => void;
}

type StatusFilter =
  | 'All'
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Overdue';
type PriorityFilter = 'All' | ActionPriority;

export function ActionTrackerView({
  state,
  evaluation,
  navigationIntent,
  onUpdateRiskAssessment,
  onCreateActionFromRisk,
  onAddAction,
  onUpdateAction,
  onDeleteAction,
  onInspectRisk,
}: ActionTrackerViewProps) {
  const [activeTab, setActiveTab] = useState<ActionTrackerTab>('controls');
  const [focusedRiskId, setFocusedRiskId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingAction, setEditingAction] = useState<ActionTrackerItem | null>(
    null
  );

  useEffect(() => {
    if (!navigationIntent) return;
    if (navigationIntent.tab) {
      setActiveTab(navigationIntent.tab);
    }
    if (navigationIntent.riskId !== undefined) {
      setFocusedRiskId(navigationIntent.riskId);
    }
  }, [navigationIntent]);

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const { actionTracker } = state;
  const { dashboard, applicableRisks, allRisks } = evaluation;
  const { actionSummary, controlImpact } = dashboard;

  const scoredApplicableRisks = useMemo(
    () => applicableRisks.filter((r) => r.isScored),
    [applicableRisks]
  );

  const extremeAndHighResidual =
    dashboard.residualBandCounts.Extreme + dashboard.residualBandCounts.High;

  // Map latest risk names from evaluated risks so Risk Name always stays synced
  const riskNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of allRisks) {
      map.set(r.riskId, r.riskName);
    }
    return map;
  }, [allRisks]);

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return actionTracker.filter((item) => {
      const overdue = isActionOverdue(item, todayIso);

      if (statusFilter === 'Overdue') {
        if (!overdue) return false;
      } else if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== 'All' && item.priority !== priorityFilter) {
        return false;
      }

      if (!q) return true;
      const resolvedRiskName = riskNameMap.get(item.riskId) ?? item.riskName;
      return (
        item.actionId.toLowerCase().includes(q) ||
        item.riskId.toLowerCase().includes(q) ||
        resolvedRiskName.toLowerCase().includes(q) ||
        item.mitigationAction.toLowerCase().includes(q) ||
        item.actionOwner.toLowerCase().includes(q)
      );
    });
  }, [
    actionTracker,
    statusFilter,
    priorityFilter,
    searchQuery,
    todayIso,
    riskNameMap,
  ]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    searchQuery.trim() !== '';

  const nextActionId = getNextActionId(actionTracker);

  const handleOpenAdd = () => {
    setModalMode('add');
    setEditingAction(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: ActionTrackerItem) => {
    setModalMode('edit');
    setEditingAction(item);
    setModalOpen(true);
  };

  const handleInlineStatusChange = (
    item: ActionTrackerItem,
    nextStatus: ActionStatus
  ) => {
    const nextPercent =
      nextStatus === 'Completed'
        ? 100
        : nextStatus === 'Not Started' && item.percentComplete === 100
          ? 0
          : item.percentComplete;

    onUpdateAction({
      ...item,
      status: nextStatus,
      percentComplete: nextPercent,
    });
  };

  const handleOpenRiskInControlsTab = (riskId: string) => {
    setFocusedRiskId(riskId);
    setActiveTab('controls');
  };

  return (
    <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
            Controls, Residual Risk &amp; Remediation · DCT-ERM-PY-001
          </p>
          <h1 className="text-2xl sm:text-[1.9rem] font-bold tracking-tight text-[#16181D] mt-1">
            Controls &amp; Mitigation Action Tracker
          </h1>
          <p className="text-sm text-[#525866] mt-1 max-w-3xl leading-relaxed">
            Apply DCT controls to reduce Inherent scores into deterministic
            Residual Risk ratings, assign treatment ownership, and track
            remediation deliverables to completion.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden={true} />
          <span>Add Mitigation Action</span>
        </button>
      </div>

      {/* Top 4-Column Executive KPI Strip */}
      <section
        aria-label="Controls and action tracker metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Card 1: Obsidian Lead Anchor — Controls Exposure Reduction */}
        <div
          data-testid="kpi-controls-reduction"
          className="bg-[#1A1C21] text-white border border-[#1A1C21] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#CBD5E1]">
              Controls Exposure Reduction
            </div>
            <div className="text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-[#6EE7B7]">
              {dashboard.scoredCount > 0
                ? `-${controlImpact.exposureReductionPercent.toFixed(1)}%`
                : '—'}
            </div>
            <div className="text-xs text-[#CBD5E1] font-mono-num flex items-center gap-1.5">
              <span>Avg {controlImpact.avgInherentScore.toFixed(1)}</span>
              <ArrowRight className="w-3 h-3 text-[#94A3B8]" aria-hidden={true} />
              <span className="text-white font-semibold">
                {controlImpact.avgResidualScore.toFixed(1)}
              </span>
              <span className="text-[#94A3B8]">
                ({controlImpact.risksReducedCount}/{dashboard.scoredCount})
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Extreme & High Residual */}
        <div
          data-testid="kpi-actions-residual"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#B42318]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-2">
            <div className="text-xs font-semibold text-[#525866]">
              Extreme &amp; High Residual
            </div>
            <div
              className={`text-[1.72rem] leading-none font-bold font-mono-num tracking-tight ${
                dashboard.residualBandCounts.Extreme > 0
                  ? 'text-[#B42318]'
                  : dashboard.residualBandCounts.High > 0
                    ? 'text-[#9A6B06]'
                    : 'text-[#157F52]'
              }`}
            >
              {extremeAndHighResidual}
            </div>
            <div className="text-xs text-[#667085] font-mono-num">
              Extreme: {dashboard.residualBandCounts.Extreme} · High:{' '}
              {dashboard.residualBandCounts.High}
            </div>
          </div>
        </div>

        {/* Card 3: Mitigation Actions */}
        <div
          data-testid="kpi-actions-total"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#1B52AA]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-2">
            <div className="text-xs font-semibold text-[#525866]">
              Mitigation Actions
            </div>
            <div className="text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-[#16181D]">
              {actionSummary.total}
            </div>
            <div className="text-xs text-[#667085] font-mono-num">
              {actionSummary.open} Open ·{' '}
              <span
                className={
                  actionSummary.overdue > 0
                    ? 'text-[#B42318] font-semibold'
                    : ''
                }
              >
                {actionSummary.overdue} Overdue
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Average Completion */}
        <div
          data-testid="kpi-actions-completion"
          className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col"
        >
          <div className="h-[3px] w-full bg-[#157F52]" aria-hidden="true" />
          <div className="p-5 flex-1 flex flex-col justify-between gap-2">
            <div className="text-xs font-semibold text-[#525866]">
              Average Action Completion
            </div>
            <div className="text-[1.72rem] leading-none font-bold font-mono-num tracking-tight text-[#1B52AA]">
              {actionSummary.averagePercentComplete}%
            </div>
            <div className="h-1.5 w-full bg-[#EEF0F4] rounded-sm overflow-hidden mt-1">
              <div
                className="h-full bg-[#1B52AA] transition-all duration-300"
                style={{ width: `${actionSummary.averagePercentComplete}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Clean 2-Tab Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Action tracker sections"
          className="inline-flex items-center p-1 bg-white border border-[#E4E7EC] rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            data-testid="tab-controls-residual"
            aria-selected={activeTab === 'controls'}
            onClick={() => setActiveTab('controls')}
            className={
              activeTab === 'controls'
                ? 'inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                : 'inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
            }
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Controls &amp; Residual Risk</span>
            <span
              className={`font-mono-num text-xs ${
                activeTab === 'controls' ? 'text-[#CBD5E1]' : 'text-[#667085]'
              }`}
            >
              ({scoredApplicableRisks.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-mitigation-register"
            aria-selected={activeTab === 'actions'}
            onClick={() => setActiveTab('actions')}
            className={
              activeTab === 'actions'
                ? 'inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-[#1A1C21] text-white font-semibold cursor-pointer whitespace-nowrap'
                : 'inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-[#525866] hover:text-[#16181D] font-medium cursor-pointer whitespace-nowrap'
            }
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden={true} />
            <span>Mitigation Actions Register</span>
            <span
              className={`font-mono-num text-xs ${
                activeTab === 'actions' ? 'text-[#CBD5E1]' : 'text-[#667085]'
              }`}
            >
              ({actionTracker.length})
            </span>
          </button>
        </div>

        <span className="text-xs text-[#667085]">
          {activeTab === 'controls'
            ? 'Configure DCT controls, status, effectiveness, and treatment ownership for each scored risk.'
            : 'Track remediation deliverables, owners, target dates, and completion status.'}
        </span>
      </div>

      {/* TAB 1: Section B — Controls, Residual Risk & Treatment Workbench */}
      {activeTab === 'controls' && (
        <ActionTrackerControlsWorkbench
          scoredRisks={scoredApplicableRisks}
          actionTracker={actionTracker}
          initialRiskId={focusedRiskId}
          onUpdateRiskAssessment={onUpdateRiskAssessment}
          onCreateActionFromRisk={onCreateActionFromRisk}
          onInspectRiskInStage2={onInspectRisk}
          onJumpToActionsTab={() => setActiveTab('actions')}
        />
      )}

      {/* TAB 2: Mitigation Actions Register CRUD Table */}
      {activeTab === 'actions' && (
        <div className="space-y-4">
          {/* Filter Toolbar */}
          <section
            aria-label="Filter mitigation actions"
            className="bg-white border border-[#E4E7EC] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search
                  className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden={true}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search mitigation actions"
                  placeholder="Search Action ID, Risk ID, action, or owner..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg text-[#16181D] placeholder:text-[#667085] focus:outline-none focus:border-[#1B52AA] focus:bg-white transition-colors"
                />
              </div>

              <select
                aria-label="Filter actions by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>

              <select
                aria-label="Filter actions by priority"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as PriorityFilter)
                }
                className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
              >
                <option value="All">All Priorities</option>
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Standard">Standard</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('All');
                    setPriorityFilter('All');
                    setSearchQuery('');
                  }}
                  className="text-xs font-semibold text-[#1B52AA] hover:text-[#143F85] px-1 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            <span className="text-xs text-[#667085] shrink-0">
              Showing{' '}
              <strong className="font-mono-num text-[#16181D]">
                {filteredActions.length}
              </strong>{' '}
              of{' '}
              <strong className="font-mono-num text-[#16181D]">
                {actionTracker.length}
              </strong>
            </span>
          </section>

          {/* Boardroom Matrix CRUD Table */}
          <section className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#1A1C21] text-white text-xs font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4 whitespace-nowrap">Action ID</th>
                    <th className="py-3.5 px-4 min-w-[200px]">Linked Risk</th>
                    <th className="py-3.5 px-4 min-w-[240px]">
                      Mitigation Action
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      Action Owner
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      Start / Target
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      % Complete
                    </th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      Edit
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {filteredActions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-12 px-5 text-center text-sm text-[#667085]"
                      >
                        {actionTracker.length === 0
                          ? 'No mitigation actions recorded yet. Click "+ Add Mitigation Action" or log one directly from the Controls & Residual Risk tab.'
                          : 'No mitigation actions match your current filters.'}
                      </td>
                    </tr>
                  ) : (
                    filteredActions.map((item) => {
                      const overdue = isActionOverdue(item, todayIso);
                      const resolvedRiskName =
                        riskNameMap.get(item.riskId) ?? item.riskName;
                      const normalizedStatus: ActionStatus =
                        item.status === 'Completed'
                          ? 'Completed'
                          : item.status === 'In Progress'
                            ? 'In Progress'
                            : 'Not Started';

                      return (
                        <tr
                          key={item.actionId}
                          className="hover:bg-[#F6F7F9]/80 transition-colors"
                        >
                          <td className="py-3.5 px-4 align-top font-mono-num font-bold text-xs text-[#16181D] whitespace-nowrap">
                            {item.actionId}
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenRiskInControlsTab(item.riskId)
                              }
                              className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
                            >
                              <div className="font-mono-num text-xs font-semibold text-[#1B52AA] group-hover:text-[#143F85] group-hover:underline">
                                {item.riskId}
                              </div>
                              <div className="text-xs font-semibold text-[#16181D] group-hover:text-[#1B52AA] mt-0.5 leading-snug">
                                {resolvedRiskName}
                              </div>
                            </button>
                          </td>

                          <td className="py-3.5 px-4 align-top text-xs sm:text-[13px] text-[#344054] leading-relaxed">
                            {item.mitigationAction}
                          </td>

                          <td className="py-3.5 px-4 align-top text-xs font-semibold text-[#16181D] whitespace-nowrap">
                            {item.actionOwner}
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <span
                              className={`text-xs ${getPriorityTextClass(item.priority)}`}
                            >
                              {item.priority}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <div className="font-mono-num text-xs text-[#667085]">
                              {item.startDate || '—'}
                            </div>
                            <div
                              className={`font-mono-num text-xs font-semibold mt-0.5 ${
                                overdue ? 'text-[#B42318]' : 'text-[#16181D]'
                              }`}
                            >
                              {item.targetDate || 'No target'}
                              {overdue && (
                                <span className="ml-1.5 font-sans text-[10px] font-bold uppercase tracking-wider text-[#B42318]">
                                  Overdue
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <select
                              aria-label={`Status for action ${item.actionId}`}
                              value={normalizedStatus}
                              onChange={(e) =>
                                handleInlineStatusChange(
                                  item,
                                  e.target.value as ActionStatus
                                )
                              }
                              className={`px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-md focus:outline-none focus:border-[#1B52AA] cursor-pointer ${
                                normalizedStatus === 'Completed'
                                  ? 'border-[#A7F3D0] text-[#157F52] bg-[#ECFDF5]'
                                  : normalizedStatus === 'In Progress'
                                    ? 'border-[#DCE8FA] text-[#1B52AA] bg-[#EBF2FE]'
                                    : 'border-[#D0D5DD] text-[#344054]'
                              }`}
                            >
                              <option value="Not Started">Not Started</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap min-w-[132px]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 bg-[#EEF0F4] rounded-sm overflow-hidden min-w-[68px]">
                                <div
                                  className={`h-full transition-all duration-200 ${
                                    item.percentComplete === 100
                                      ? 'bg-[#157F52]'
                                      : overdue
                                        ? 'bg-[#B42318]'
                                        : 'bg-[#1B52AA]'
                                  }`}
                                  style={{ width: `${item.percentComplete}%` }}
                                />
                              </div>
                              <span className="font-mono-num text-xs font-semibold text-[#16181D] w-9 text-right">
                                {item.percentComplete}%
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(item)}
                                aria-label={`Edit action ${item.actionId}`}
                                className="p-1.5 rounded-md text-[#525866] hover:text-[#1B52AA] hover:bg-[#EBF2FE] transition-colors cursor-pointer"
                              >
                                <Pencil
                                  className="w-3.5 h-3.5"
                                  aria-hidden={true}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteAction(item.actionId)}
                                aria-label={`Delete action ${item.actionId}`}
                                className="p-1.5 rounded-md text-[#525866] hover:text-[#B42318] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                              >
                                <Trash2
                                  className="w-3.5 h-3.5"
                                  aria-hidden={true}
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Add / Edit Action Modal */}
      <ActionTrackerModal
        isOpen={modalOpen}
        mode={modalMode}
        nextActionId={nextActionId}
        initialAction={editingAction}
        applicableRisks={applicableRisks}
        defaultOwner={state.metadata.productOwner}
        onClose={() => setModalOpen(false)}
        onSave={(savedAction) => {
          if (modalMode === 'edit') {
            onUpdateAction(savedAction);
          } else {
            onAddAction(savedAction);
          }
        }}
      />
    </main>
  );
}
