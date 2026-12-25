import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  currentUseCaseName: string;
}

export function ConfirmResetModal({
  isOpen,
  onCancel,
  onConfirm,
  currentUseCaseName,
}: ConfirmResetModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-reset-title"
    >
      <div
        className="fixed inset-0 bg-[#16181D]/50 backdrop-blur-[1px]"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white border border-[#E4E7EC] rounded-xl overflow-hidden shadow-[0_8px_28px_rgba(22,24,29,0.16)]">
        <div className="h-[3px] w-full bg-[#B42318]" aria-hidden="true" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden={true} />
              </div>
              <div>
                <h2
                  id="confirm-reset-title"
                  className="text-base font-bold text-[#16181D]"
                >
                  Start New Assessment?
                </h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  This clears all saved local progress
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel reset"
              className="p-1.5 rounded-lg text-[#667085] hover:text-[#16181D] hover:bg-[#F6F7F9] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden={true} />
            </button>
          </div>

          <p className="text-sm text-[#525866] leading-relaxed mt-4">
            Resetting will clear{' '}
            {currentUseCaseName ? (
              <strong className="text-[#16181D]">{currentUseCaseName}</strong>
            ) : (
              'the current assessment'
            )}
            , including Stage 1 intake answers, Stage 2 risk scores, custom
            context risks, and Action Tracker records.
          </p>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg bg-white border border-[#D0D5DD] text-sm font-semibold text-[#16181D] hover:border-[#1B52AA] hover:bg-[#F6F7F9] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 rounded-lg bg-[#B42318] text-white hover:bg-[#912018] text-sm font-semibold transition-colors cursor-pointer"
            >
              Reset Assessment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
