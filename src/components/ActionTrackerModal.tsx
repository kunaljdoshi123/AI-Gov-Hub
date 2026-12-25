import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  ActionPriority,
  ActionStatus,
  ActionTrackerItem,
  EvaluatedRisk,
} from '../types/riskFramework';
import { getTodayIsoDate } from '../utils/scoringEngine';

interface ActionTrackerModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  nextActionId: string;
  initialAction: ActionTrackerItem | null;
  applicableRisks: EvaluatedRisk[];
  defaultOwner: string;
  onClose: () => void;
  onSave: (action: ActionTrackerItem) => void;
}

const PRIORITY_OPTIONS: ActionPriority[] = ['Urgent', 'High', 'Standard'];
const STATUS_OPTIONS: Array<Extract<ActionStatus, 'Not Started' | 'In Progress' | 'Completed'>> = [
  'Not Started',
  'In Progress',
  'Completed',
];

export function ActionTrackerModal({
  isOpen,
  mode,
  nextActionId,
  initialAction,
  applicableRisks,
  defaultOwner,
  onClose,
  onSave,
}: ActionTrackerModalProps) {
  const [riskId, setRiskId] = useState('');
  const [riskName, setRiskName] = useState('');
  const [mitigationAction, setMitigationAction] = useState('');
  const [actionOwner, setActionOwner] = useState('');
  const [priority, setPriority] = useState<ActionPriority>('High');
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [status, setStatus] = useState<ActionStatus>('Not Started');
  const [percentComplete, setPercentComplete] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'edit' && initialAction) {
      setRiskId(initialAction.riskId);
      setRiskName(initialAction.riskName);
      setMitigationAction(initialAction.mitigationAction);
      setActionOwner(initialAction.actionOwner);
      setPriority(initialAction.priority);
      setStartDate(initialAction.startDate);
      setTargetDate(initialAction.targetDate);
      setStatus(
        initialAction.status === 'Completed'
          ? 'Completed'
          : initialAction.status === 'In Progress'
            ? 'In Progress'
            : 'Not Started'
      );
      setPercentComplete(
        initialAction.status === 'Completed'
          ? 100
          : Math.round(initialAction.percentComplete / 5) * 5
      );
      setErrorMessage('');
      return;
    }

    const firstRisk = applicableRisks[0];
    setRiskId(firstRisk?.riskId ?? '');
    setRiskName(firstRisk?.riskName ?? '');
    setMitigationAction('');
    setActionOwner(defaultOwner.trim() || '');
    setPriority(firstRisk?.priority ?? 'Standard');
    setStartDate(getTodayIsoDate());
    setTargetDate('');
    setStatus('Not Started');
    setPercentComplete(0);
    setErrorMessage('');
  }, [isOpen, mode, initialAction, applicableRisks, defaultOwner]);

  const riskOptions = useMemo(() => {
    const map = new Map<string, { riskId: string; riskName: string; priority: ActionPriority | null }>();
    for (const r of applicableRisks) {
      map.set(r.riskId, {
        riskId: r.riskId,
        riskName: r.riskName,
        priority: r.priority,
      });
    }
    if (mode === 'edit' && initialAction && !map.has(initialAction.riskId)) {
      map.set(initialAction.riskId, {
        riskId: initialAction.riskId,
        riskName: `${initialAction.riskName} (currently inactive)`,
        priority: initialAction.priority,
      });
    }
    return Array.from(map.values());
  }, [applicableRisks, mode, initialAction]);

  if (!isOpen) return null;

  const displayActionId =
    mode === 'edit' && initialAction ? initialAction.actionId : nextActionId;

  const handleSelectRisk = (nextRiskId: string) => {
    setRiskId(nextRiskId);
    const matched = applicableRisks.find((r) => r.riskId === nextRiskId);
    if (matched) {
      setRiskName(matched.riskName);
      setPriority(matched.priority ?? 'Standard');
      if (!actionOwner.trim() && matched.assessment.riskOwner.trim()) {
        setActionOwner(matched.assessment.riskOwner.trim());
      }
      if (!targetDate && matched.assessment.targetDate) {
        setTargetDate(matched.assessment.targetDate);
      }
    } else if (initialAction && initialAction.riskId === nextRiskId) {
      setRiskName(initialAction.riskName);
    } else {
      setRiskName('');
    }
  };

  const handleStatusChange = (nextStatus: ActionStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'Completed') {
      setPercentComplete(100);
    } else if (nextStatus === 'Not Started' && percentComplete === 100) {
      setPercentComplete(0);
    }
  };

  const handlePercentChange = (nextPercent: number) => {
    setPercentComplete(nextPercent);
    if (nextPercent === 100) {
      setStatus('Completed');
    } else if (status === 'Completed' && nextPercent < 100) {
      setStatus('In Progress');
    } else if (nextPercent > 0 && status === 'Not Started') {
      setStatus('In Progress');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!riskId) {
      setErrorMessage('Please select an applicable Risk ID.');
      return;
    }
    if (!mitigationAction.trim()) {
      setErrorMessage('Mitigation Action description is required.');
      return;
    }
    if (!actionOwner.trim()) {
      setErrorMessage('Action Owner is required.');
      return;
    }

    const finalPercent = status === 'Completed' ? 100 : percentComplete;
    onSave({
      actionId: displayActionId,
      riskId,
      riskName: riskName || riskId,
      mitigationAction: mitigationAction.trim(),
      actionOwner: actionOwner.trim(),
      priority,
      startDate,
      targetDate,
      status,
      percentComplete: finalPercent,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#16181D]/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
    >
      <div className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-[0_12px_36px_rgba(22,24,29,0.18)]">
        {/* Obsidian Modal Header */}
        <div className="bg-[#1A1C21] text-white shrink-0">
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                MITIGATION ACTION ·{' '}
                <span className="font-mono-num">{displayActionId}</span>
              </p>
              <h2
                id="action-modal-title"
                className="text-lg font-bold text-white mt-0.5"
              >
                {mode === 'edit'
                  ? 'Edit Mitigation Action'
                  : 'Add Mitigation Action'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mitigation action modal"
              className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden={true} />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-4"
        >
          {errorMessage && (
            <div
              role="alert"
              className="bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] rounded-lg px-3.5 py-2.5 text-xs font-semibold"
            >
              {errorMessage}
            </div>
          )}

          {applicableRisks.length === 0 && mode === 'add' && (
            <div className="bg-[#FDF3D7] border border-[#F5D680] text-[#9A6B06] rounded-lg px-3.5 py-2.5 text-xs font-medium">
              No applicable risks are currently active. Complete Stage 1 Intake
              Screening first so risks can be linked to mitigation actions.
            </div>
          )}

          {/* Linked Applicable Risk */}
          <div>
            <label
              htmlFor="action-risk-id"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              Linked Applicable Risk <span className="text-[#B42318]">*</span>
            </label>
            <select
              id="action-risk-id"
              value={riskId}
              onChange={(e) => handleSelectRisk(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors cursor-pointer"
            >
              {riskOptions.length === 0 ? (
                <option value="">No applicable risks available</option>
              ) : (
                riskOptions.map((opt) => (
                  <option key={opt.riskId} value={opt.riskId}>
                    {opt.riskId} — {opt.riskName}
                  </option>
                ))
              )}
            </select>
            {riskName && (
              <p className="text-xs text-[#667085] mt-1">
                Auto-populated Risk Name:{' '}
                <strong className="text-[#16181D]">{riskName}</strong>
              </p>
            )}
          </div>

          {/* Mitigation Action Description */}
          <div>
            <label
              htmlFor="action-description"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              Mitigation Action Description{' '}
              <span className="text-[#B42318]">*</span>
            </label>
            <textarea
              id="action-description"
              rows={3}
              value={mitigationAction}
              onChange={(e) => setMitigationAction(e.target.value)}
              placeholder="Specify the concrete control, engineering safeguard, or governance deliverable required to reduce residual exposure..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
            />
          </div>

          {/* Owner & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="action-owner"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Action Owner <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="action-owner"
                type="text"
                value={actionOwner}
                onChange={(e) => setActionOwner(e.target.value)}
                placeholder="e.g., Security Engineering, DPO"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="action-priority"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Priority
              </label>
              <select
                id="action-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActionPriority)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors cursor-pointer"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start Date, Target Date, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="action-start-date"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Start Date
              </label>
              <input
                id="action-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="action-target-date"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Target Date
              </label>
              <input
                id="action-target-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="action-status"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Status
              </label>
              <select
                id="action-status"
                value={status}
                onChange={(e) =>
                  handleStatusChange(e.target.value as ActionStatus)
                }
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] transition-colors cursor-pointer"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* % Complete Slider (0-100 in 5% increments) */}
          <div className="bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="action-percent-slider"
                className="text-xs font-semibold uppercase tracking-wider text-[#525866]"
              >
                Completion Progress
              </label>
              <span className="font-mono-num text-sm font-bold text-[#1B52AA]">
                {percentComplete}%
              </span>
            </div>
            <input
              id="action-percent-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={percentComplete}
              onChange={(e) => handlePercentChange(Number(e.target.value))}
              className="w-full accent-[#1B52AA] cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] font-mono-num text-[#667085] mt-1">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-[#EEF0F4] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-[#D0D5DD] text-[#16181D] hover:border-[#1B52AA] hover:bg-[#F6F7F9] text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={applicableRisks.length === 0 && mode === 'add'}
              className="px-5 py-2 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {mode === 'edit' ? 'Save Changes' : 'Add Action'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
