import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';

interface ModuleErrorBoundaryProps {
  children: ReactNode;
  moduleName?: string;
  onReturnToPlatformHome?: () => void;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Contains unexpected runtime errors inside the AI Risk Advisor module so
 * the host AI Governance Platform (and AI Value Advisor) remains stable.
 */
export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  public state: ModuleErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AI Risk Advisor ErrorBoundary]', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const moduleLabel = this.props.moduleName ?? 'AI Risk Advisor';

    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="h-[3px] bg-[#B42318]" aria-hidden="true" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden={true} />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B42318]">
                  Module Recovery
                </p>
                <h2 className="text-xl font-bold text-[#16181D]">
                  {moduleLabel} encountered an error
                </h2>
                <p className="text-sm text-[#525866] leading-relaxed">
                  The rest of the platform and your saved browser data remain
                  unaffected. Try reloading this module or return to Governance
                  Home.
                </p>
              </div>
            </div>

            {this.state.errorMessage && (
              <div className="rounded-lg bg-[#F6F7F9] border border-[#E4E7EC] px-4 py-3 text-xs font-mono-num text-[#525866] break-words">
                {this.state.errorMessage}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16181D] hover:bg-[#2B2F36] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden={true} />
                <span>Reload {moduleLabel}</span>
              </button>

              {this.props.onReturnToPlatformHome && (
                <button
                  type="button"
                  onClick={this.props.onReturnToPlatformHome}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#D0D5DD] hover:border-[#1B52AA] hover:text-[#1B52AA] text-[#16181D] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden={true} />
                  <span>Return to Governance Home</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
