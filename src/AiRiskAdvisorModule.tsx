import { useEffect, useMemo, useState } from 'react';
import {
  ActionTrackerView,
  type ActionTrackerNavigationIntent,
} from './components/ActionTrackerView';
import { ConfirmResetModal } from './components/ConfirmResetModal';
import { ExecutiveDashboardView } from './components/ExecutiveDashboardView';
import { Header } from './components/Header';
import { HomeLandingView } from './components/HomeLandingView';
import { ModuleErrorBoundary } from './components/ModuleErrorBoundary';
import { ReferenceLibrariesDrawer } from './components/ReferenceLibrariesDrawer';
import { Stage1IntakeView } from './components/Stage1IntakeView';
import { StageProcessTracker } from './components/StageProcessTracker';
import {
  Stage2RiskRegisterView,
  type Stage2NavigationIntent,
} from './components/Stage2RiskRegisterView';
import type {
  ActionTrackerItem,
  AssessmentState,
  CustomContextRisk,
  ErmCategory,
  EvaluatedRisk,
  NavigationView,
  RiskAssessmentInput,
  UseCaseMetadata,
  YesNoAnswer,
} from './types/riskFramework';
import {
  DEFAULT_RISK_ASSESSMENT_INPUT,
  evaluateAssessment,
  getNextActionId,
  getTodayIsoDate,
} from './utils/scoringEngine';
import {
  createEmptyAssessmentState,
  createSampleAssessmentState,
  loadAssessmentState,
  saveAssessmentState,
} from './utils/storage';

export interface AiRiskAdvisorModuleProps {
  /** Set true when mounted inside the unified AI Governance Platform shell. */
  embedded?: boolean;
  /** Pixel height of the host platform header bar when embedded (e.g. 56). */
  topOffsetPx?: number;
  /** Optional starting sub-view inside AI Risk Advisor. */
  initialView?: NavigationView;
  /** Optional callback invoked by the error boundary recovery button. */
  onReturnToPlatformHome?: () => void;
}

function AiRiskAdvisorWorkspace({
  embedded = false,
  topOffsetPx = 0,
  initialView = 'home',
}: Omit<AiRiskAdvisorModuleProps, 'onReturnToPlatformHome'>) {
  const [activeView, setActiveView] = useState<NavigationView>(initialView);
  const [assessmentState, setAssessmentState] = useState<AssessmentState>(() =>
    loadAssessmentState()
  );
  const [registerIntent, setRegisterIntent] =
    useState<Stage2NavigationIntent | null>(null);
  const [actionTrackerIntent, setActionTrackerIntent] =
    useState<ActionTrackerNavigationIntent | null>(null);
  const [librariesDrawerOpen, setLibrariesDrawerOpen] = useState(false);
  const [librariesInitialTab, setLibrariesInitialTab] = useState<
    'controls' | 'risks' | 'guide'
  >('controls');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Persist AssessmentState automatically to isolated localStorage key
  useEffect(() => {
    saveAssessmentState(assessmentState);
  }, [assessmentState]);

  // Reset scroll to top on view switch or drill-down navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeView, registerIntent?.nonce, actionTrackerIntent?.nonce]);

  // Deterministic DCT-ERM-PY-001 evaluation derived purely from state
  const evaluation = useMemo(
    () => evaluateAssessment(assessmentState),
    [assessmentState]
  );

  const handleOpenLibraries = (
    tab: 'controls' | 'risks' | 'guide' = 'controls'
  ) => {
    setLibrariesInitialTab(tab);
    setLibrariesDrawerOpen(true);
  };

  const handleLoadSample = () => {
    setAssessmentState(createSampleAssessmentState());
    setRegisterIntent(null);
    if (activeView === 'home') {
      setActiveView('dashboard');
    }
  };

  const handleConfirmReset = () => {
    setAssessmentState(createEmptyAssessmentState());
    setRegisterIntent(null);
    setResetModalOpen(false);
    if (activeView === 'home') {
      setActiveView('intake');
    }
  };

  const handleNavigateToUnscoredRegister = () => {
    setRegisterIntent({
      scope: 'unscored',
      ermFilter: 'All',
      openRiskId: null,
      nonce: Date.now(),
    });
    setActiveView('register');
  };

  const handleInspectRiskInRegister = (riskId: string) => {
    const targetRisk = evaluation.allRisks.find((r) => r.riskId === riskId);
    setRegisterIntent({
      scope: targetRisk && !targetRisk.applicable ? 'all' : 'applicable',
      ermFilter: 'All',
      openRiskId: riskId,
      nonce: Date.now(),
    });
    setActiveView('register');
  };

  const handleInspectErmPillar = (ermCategory: ErmCategory) => {
    setRegisterIntent({
      scope: 'applicable',
      ermFilter: ermCategory,
      openRiskId: null,
      nonce: Date.now(),
    });
    setActiveView('register');
  };

  const handleConfigureRiskControls = (riskId: string) => {
    setActionTrackerIntent({
      tab: 'controls',
      riskId,
      nonce: Date.now(),
    });
    setActiveView('actions');
  };

  const handleNavigateToActionTrackerControls = () => {
    setActionTrackerIntent({
      tab: 'controls',
      riskId: null,
      nonce: Date.now(),
    });
    setActiveView('actions');
  };

  const handleUpdateMetadata = <K extends keyof UseCaseMetadata>(
    field: K,
    value: UseCaseMetadata[K]
  ) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      metadata: {
        ...prev.metadata,
        [field]: value,
      },
    }));
  };

  const handleAnswerQuestion = (questionId: string, answer: YesNoAnswer) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      intakeAnswers: {
        ...prev.intakeAnswers,
        [questionId]: answer,
      },
    }));
  };

  const handleUpdateRiskAssessment = (
    riskId: string,
    patch: Partial<RiskAssessmentInput>
  ) => {
    setAssessmentState((prev) => {
      const existing =
        prev.riskAssessments[riskId] ?? DEFAULT_RISK_ASSESSMENT_INPUT;
      return {
        ...prev,
        lastUpdatedAt: new Date().toISOString(),
        riskAssessments: {
          ...prev.riskAssessments,
          [riskId]: {
            ...existing,
            ...patch,
          },
        },
      };
    });
  };

  const handleAddCustomRisk = (customRisk: CustomContextRisk) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      customContextRisks: [...prev.customContextRisks, customRisk],
    }));
  };

  const handleDeleteCustomRisk = (riskId: string) => {
    setAssessmentState((prev) => {
      const nextAssessments = { ...prev.riskAssessments };
      delete nextAssessments[riskId];
      return {
        ...prev,
        lastUpdatedAt: new Date().toISOString(),
        customContextRisks: prev.customContextRisks.filter(
          (r) => r.riskId !== riskId
        ),
        riskAssessments: nextAssessments,
      };
    });
  };

  const handleCreateActionFromRisk = (risk: EvaluatedRisk) => {
    setAssessmentState((prev) => {
      const nextId = getNextActionId(prev.actionTracker);
      const today = getTodayIsoDate();
      const newAction: ActionTrackerItem = {
        actionId: nextId,
        riskId: risk.riskId,
        riskName: risk.riskName,
        mitigationAction: risk.assessment.controlsApplied.trim()
          ? `Implement and verify controls: ${risk.assessment.controlsApplied.trim()}`
          : `Define and implement mitigation controls for ${risk.riskName}`,
        actionOwner:
          risk.assessment.riskOwner.trim() ||
          prev.metadata.productOwner.trim() ||
          'Unassigned',
        priority: risk.priority ?? 'Standard',
        startDate: today,
        targetDate: risk.assessment.targetDate || '',
        status: 'Not Started',
        percentComplete: 0,
      };
      return {
        ...prev,
        lastUpdatedAt: new Date().toISOString(),
        actionTracker: [...prev.actionTracker, newAction],
      };
    });
  };

  const handleAddAction = (action: ActionTrackerItem) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      actionTracker: [...prev.actionTracker, action],
    }));
  };

  const handleUpdateAction = (updated: ActionTrackerItem) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      actionTracker: prev.actionTracker.map((item) =>
        item.actionId === updated.actionId ? updated : item
      ),
    }));
  };

  const handleDeleteAction = (actionId: string) => {
    setAssessmentState((prev) => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      actionTracker: prev.actionTracker.filter(
        (item) => item.actionId !== actionId
      ),
    }));
  };

  return (
    <div
      className={`${
        embedded ? 'flex-1' : 'min-h-screen'
      } text-[#16181D] flex flex-col ${
        activeView === 'home' ? 'bg-white' : 'bg-[#F6F7F9]'
      }`}
    >
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenLibraries={() => handleOpenLibraries('controls')}
        onLoadSample={handleLoadSample}
        onRequestReset={() => setResetModalOpen(true)}
        isSampleLoaded={assessmentState.isSampleLoaded}
        embedded={embedded}
        topOffsetPx={topOffsetPx}
      />

      <div className={activeView === 'home' ? 'flex-1' : 'flex-1 pb-4'}>
        {activeView === 'home' && (
          <HomeLandingView
            onStartAssessment={() => setActiveView('intake')}
            onExploreSample={handleLoadSample}
          />
        )}

        {activeView === 'dashboard' && (
          <ExecutiveDashboardView
            state={assessmentState}
            evaluation={evaluation}
            onNavigateToStage1={() => setActiveView('intake')}
            onNavigateToActions={() => setActiveView('actions')}
            onScoreMissingRisks={handleNavigateToUnscoredRegister}
            onInspectRisk={handleInspectRiskInRegister}
            onInspectErmPillar={handleInspectErmPillar}
          />
        )}

        {activeView === 'intake' && (
          <Stage1IntakeView
            state={assessmentState}
            evaluation={evaluation}
            onUpdateMetadata={handleUpdateMetadata}
            onAnswerQuestion={handleAnswerQuestion}
            onProceedToStage2={() => setActiveView('register')}
            stickyTopOffsetPx={embedded ? topOffsetPx + 78 : undefined}
          />
        )}

        {activeView === 'register' && (
          <Stage2RiskRegisterView
            state={assessmentState}
            evaluation={evaluation}
            navigationIntent={registerIntent}
            onUpdateRiskAssessment={handleUpdateRiskAssessment}
            onAddCustomRisk={handleAddCustomRisk}
            onDeleteCustomRisk={handleDeleteCustomRisk}
            onConfigureControls={handleConfigureRiskControls}
            onNavigateToActionTracker={handleNavigateToActionTrackerControls}
          />
        )}

        {activeView === 'actions' && (
          <ActionTrackerView
            state={assessmentState}
            evaluation={evaluation}
            navigationIntent={actionTrackerIntent}
            onUpdateRiskAssessment={handleUpdateRiskAssessment}
            onCreateActionFromRisk={handleCreateActionFromRisk}
            onAddAction={handleAddAction}
            onUpdateAction={handleUpdateAction}
            onDeleteAction={handleDeleteAction}
            onInspectRisk={handleInspectRiskInRegister}
          />
        )}
      </div>

      <StageProcessTracker
        activeView={activeView}
        evaluation={evaluation}
        onSelectView={setActiveView}
      />

      <ReferenceLibrariesDrawer
        isOpen={librariesDrawerOpen}
        onClose={() => setLibrariesDrawerOpen(false)}
        initialTab={librariesInitialTab}
      />

      <ConfirmResetModal
        isOpen={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
        currentUseCaseName={assessmentState.metadata.useCaseName}
      />
    </div>
  );
}

/**
 * Self-contained embeddable entry point for mounting AI Risk Advisor inside
 * the unified AI Governance Platform (AI Value Advisor host repository).
 */
export function AiRiskAdvisorModule({
  onReturnToPlatformHome,
  ...props
}: AiRiskAdvisorModuleProps) {
  return (
    <ModuleErrorBoundary
      moduleName="AI Risk Advisor"
      onReturnToPlatformHome={onReturnToPlatformHome}
    >
      <AiRiskAdvisorWorkspace {...props} />
    </ModuleErrorBoundary>
  );
}

export default AiRiskAdvisorModule;
