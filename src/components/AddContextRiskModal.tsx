import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { frameworkData } from '../data/frameworkData';
import type { CustomContextRisk, ErmCategory } from '../types/riskFramework';

interface AddContextRiskModalProps {
  isOpen: boolean;
  nextRiskId: string;
  onClose: () => void;
  onSave: (risk: CustomContextRisk) => void;
}

const AI_RISK_CATEGORIES = Object.keys(
  frameworkData.lists.aiRiskCategoryToErmCategory
);

export function AddContextRiskModal({
  isOpen,
  nextRiskId,
  onClose,
  onSave,
}: AddContextRiskModalProps) {
  const [riskName, setRiskName] = useState('');
  const [category, setCategory] = useState(AI_RISK_CATEGORIES[0] ?? 'Operational');
  const [stage, setStage] = useState(
    frameworkData.lists.aiLifecycleStages[2] ?? 'Risk Assessment & Classification'
  );
  const [riskDescription, setRiskDescription] = useState('');
  const [assessmentQuestion, setAssessmentQuestion] = useState('');
  const [nistAiRmfRef, setNistAiRmfRef] = useState('');
  const [suggestedControlsRaw, setSuggestedControlsRaw] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setRiskName('');
    setCategory(AI_RISK_CATEGORIES[0] ?? 'Operational');
    setStage(
      frameworkData.lists.aiLifecycleStages[2] ?? 'Risk Assessment & Classification'
    );
    setRiskDescription('');
    setAssessmentQuestion('');
    setNistAiRmfRef('');
    setSuggestedControlsRaw('');
    setErrorMessage('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ermCategory: ErmCategory =
    frameworkData.lists.aiRiskCategoryToErmCategory[category] ?? 'Operational';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!riskName.trim()) {
      setErrorMessage('Risk Name is required.');
      return;
    }
    if (!riskDescription.trim()) {
      setErrorMessage('Risk Description is required.');
      return;
    }
    if (!assessmentQuestion.trim()) {
      setErrorMessage('Assessment Question is required.');
      return;
    }

    const parsedControls = suggestedControlsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      riskId: nextRiskId,
      dctTrustControlId: '',
      category,
      ermCategory,
      riskName: riskName.trim(),
      riskDescription: riskDescription.trim(),
      stage,
      assessmentQuestion: assessmentQuestion.trim(),
      nistAiRmfRef: nistAiRmfRef.trim(),
      suggestedControls: parsedControls,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-context-risk-title"
    >
      <div
        className="fixed inset-0 bg-[#16181D]/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl bg-white border border-[#E4E7EC] rounded-xl overflow-hidden shadow-[0_8px_28px_rgba(22,24,29,0.18)] max-h-[92vh] flex flex-col">
        <div className="bg-[#1A1C21] text-white shrink-0">
          <div className="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true" />
          <div className="px-6 py-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]">
                CUSTOM CONTEXT RISK · TRIGGER: CUSTOM
              </p>
              <h2
                id="add-context-risk-title"
                className="text-base font-bold text-white mt-0.5 flex items-center gap-2"
              >
                <span>Add Context-Specific Risk</span>
                <span className="font-mono-num text-xs font-semibold text-[#E5A91A]">
                  {nextRiskId}
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Add Context Risk modal"
              className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden={true} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 overflow-y-auto flex-1"
        >
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-xs font-semibold text-[#B42318]"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="custom-risk-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              Risk Name *
            </label>
            <input
              id="custom-risk-name"
              type="text"
              value={riskName}
              onChange={(e) => {
                setRiskName(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="e.g., Third-party ticketing API outage during peak festival traffic"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-risk-category"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                AI Risk Category *
              </label>
              <select
                id="custom-risk-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
              >
                {AI_RISK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5">
                Auto-Mapped ERM Category
              </span>
              <div
                data-testid="auto-erm-category"
                className="w-full px-3.5 py-2.5 text-sm font-semibold bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg text-[#1B52AA]"
              >
                {ermCategory}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-risk-stage"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              AI Lifecycle Stage *
            </label>
            <select
              id="custom-risk-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] focus:outline-none focus:border-[#1B52AA] cursor-pointer"
            >
              {frameworkData.lists.aiLifecycleStages.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="custom-risk-description"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              Risk Description *
            </label>
            <textarea
              id="custom-risk-description"
              rows={2}
              value={riskDescription}
              onChange={(e) => {
                setRiskDescription(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="Describe the use-case-specific failure mode, vulnerability, or exposure..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="custom-risk-question"
              className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
            >
              Assessment Question *
            </label>
            <textarea
              id="custom-risk-question"
              rows={2}
              value={assessmentQuestion}
              onChange={(e) => {
                setAssessmentQuestion(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="What specific governance or technical check verifies this risk is controlled?"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="custom-risk-nist"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                NIST AI RMF Ref (Optional)
              </label>
              <input
                id="custom-risk-nist"
                type="text"
                value={nistAiRmfRef}
                onChange={(e) => setNistAiRmfRef(e.target.value)}
                placeholder="e.g., MANAGE 2.4"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="custom-risk-controls"
                className="block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5"
              >
                Suggested Controls (Optional, comma-separated)
              </label>
              <input
                id="custom-risk-controls"
                type="text"
                value={suggestedControlsRaw}
                onChange={(e) => setSuggestedControlsRaw(e.target.value)}
                placeholder="e.g., C-012, C-031"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#EEF0F4] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-[#D0D5DD] text-sm font-semibold text-[#16181D] hover:border-[#1B52AA] hover:bg-[#F6F7F9] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16181D] text-white hover:bg-[#2B2F36] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden={true} />
              <span>Add Context Risk</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
