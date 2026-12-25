import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  FullAssessmentEvaluation,
  NavigationView,
} from '../types/riskFramework';

interface StageProcessTrackerProps {
  activeView: NavigationView;
  evaluation: FullAssessmentEvaluation;
  onSelectView: (view: NavigationView) => void;
}

interface ProcessStage {
  id: Exclude<NavigationView, 'home'>;
  label: string;
  shortLabel: string;
}

const PROCESS_STAGES: ProcessStage[] = [
  { id: 'intake', label: 'Intake Screening', shortLabel: 'Intake' },
  { id: 'register', label: 'Detailed Risk Screening', shortLabel: 'Detailed Screening' },
  { id: 'actions', label: 'Action Tracker', shortLabel: 'Actions' },
  { id: 'dashboard', label: 'Executive Dashboard', shortLabel: 'Dashboard' },
];

export function StageProcessTracker({
  activeView,
  evaluation,
  onSelectView,
}: StageProcessTrackerProps) {
  if (activeView === 'home') return null;

  const currentIndex = PROCESS_STAGES.findIndex((s) => s.id === activeView);
  if (currentIndex === -1) return null;

  const totalStages = PROCESS_STAGES.length;
  const remainingStages = totalStages - (currentIndex + 1);
  const prevStage = currentIndex > 0 ? PROCESS_STAGES[currentIndex - 1] : null;
  const nextStage =
    currentIndex < totalStages - 1 ? PROCESS_STAGES[currentIndex + 1] : null;

  const { stage1, dashboard } = evaluation;

  const isStageCompleted = (stageId: ProcessStage['id']): boolean => {
    switch (stageId) {
      case 'intake':
        return stage1.isComplete;
      case 'register':
        return dashboard.applicableTotal > 0 && dashboard.unscoredCount === 0;
      case 'actions':
        return dashboard.actionSummary.total > 0 && currentIndex > 2;
      case 'dashboard':
        return (
          stage1.isComplete &&
          dashboard.applicableTotal > 0 &&
          dashboard.unscoredCount === 0
        );
    }
  };

  const navigateAndScrollTop = (target: NavigationView) => {
    onSelectView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      aria-label="Assessment stage process tracker"
      data-testid="stage-process-tracker"
      className="sticky bottom-0 z-30 w-full bg-white/95 backdrop-blur-sm border-t border-[#E4E7EC] shadow-[0_-2px_12px_rgba(22,24,29,0.05)] no-print"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 h-[76px] flex items-center justify-between gap-3 lg:gap-6">
        {/* Left: Stage Counter */}
        <div className="hidden sm:flex flex-col justify-center pr-4 lg:pr-6 border-r border-[#EEF0F4] shrink-0 min-w-[116px]">
          <div
            data-testid="tracker-stage-counter"
            className="text-[13px] font-bold text-[#16181D] leading-tight"
          >
            Stage {currentIndex + 1} of {totalStages}
          </div>
          <div className="text-[11px] text-[#667085] mt-0.5 leading-tight">
            {remainingStages === 0
              ? 'Final stage'
              : `${remainingStages} ${remainingStages === 1 ? 'stage' : 'stages'} left`}
          </div>
        </div>

        {/* Center: Connected Process Stepper */}
        <nav
          aria-label="Assessment stages"
          className="flex-1 min-w-0 overflow-x-auto no-scrollbar"
        >
          <ol className="relative flex items-center justify-between min-w-[440px] max-w-[940px] mx-auto px-1">
            {/* Continuous connecting line aligned horizontally through the dot centers */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[19px] h-[1.5px] bg-[#E4E7EC]"
            />

            {PROCESS_STAGES.map((stage, idx) => {
              const isActive = idx === currentIndex;
              const isComplete = !isActive && isStageCompleted(stage.id);
              const isPassed = !isActive && idx < currentIndex;

              return (
                <li
                  key={stage.id}
                  className="relative z-10 flex-1 flex justify-center"
                >
                  <button
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => navigateAndScrollTop(stage.id)}
                    className={
                      isActive
                        ? 'group flex flex-col items-center justify-center rounded-lg bg-[#EBF2FE]/70 border border-[#DCE8FA] border-b-[2.5px] border-b-[#1B52AA] px-3.5 sm:px-5 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]'
                        : 'group flex flex-col items-center justify-center rounded-lg px-2.5 sm:px-4 py-2 hover:bg-[#F6F7F9] border border-transparent transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]'
                    }
                  >
                    {/* Step Node Indicator */}
                    {isActive ? (
                      <span className="w-[22px] h-[22px] rounded-full bg-[#16181D] flex items-center justify-center shrink-0">
                        <span className="w-2 h-2 rounded-full bg-[#E9A815]" />
                      </span>
                    ) : isComplete ? (
                      <span className="w-[22px] h-[22px] rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#157F52] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[2.5]" aria-hidden={true} />
                      </span>
                    ) : isPassed ? (
                      <span className="w-[22px] h-[22px] rounded-full bg-[#DCE8FA] flex items-center justify-center shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1B52AA]" />
                      </span>
                    ) : (
                      <span className="w-[22px] h-[22px] rounded-full bg-[#E4E7EC] flex items-center justify-center shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#98A2B3]" />
                      </span>
                    )}

                    {/* Stage Label */}
                    <span
                      className={
                        isActive
                          ? 'mt-1.5 text-xs font-bold text-[#16181D] whitespace-nowrap leading-none'
                          : 'mt-1.5 text-xs font-medium text-[#525866] group-hover:text-[#16181D] whitespace-nowrap leading-none'
                      }
                    >
                      <span className="hidden md:inline">{stage.label}</span>
                      <span className="md:hidden">{stage.shortLabel}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Right: Prev / Next Navigation Buttons */}
        <div className="flex items-center gap-2 pl-3 lg:pl-5 border-l border-[#EEF0F4] shrink-0">
          <button
            type="button"
            onClick={() =>
              navigateAndScrollTop(prevStage ? prevStage.id : 'home')
            }
            className="inline-flex items-center gap-1 px-3 sm:px-3.5 py-2 rounded-lg bg-white border border-[#D0D5DD] text-xs sm:text-[13px] font-semibold text-[#16181D] hover:border-[#1B52AA] hover:bg-[#F6F7F9] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
            <span>{prevStage ? 'Back' : 'Home'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigateAndScrollTop(nextStage ? nextStage.id : 'home')
            }
            className="inline-flex items-center gap-1 px-3.5 sm:px-4 py-2 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B52AA]"
          >
            <span>{nextStage ? 'Next' : 'Home'}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
          </button>
        </div>
      </div>
    </footer>
  );
}
