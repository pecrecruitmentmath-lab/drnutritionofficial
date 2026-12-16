import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFDFB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DCE7DF] rounded-2xl p-8 shadow-sm">
            <div className="flex items-center gap-3 text-[#B42318] mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-xl font-semibold">Something went wrong</h2>
            </div>
            <p className="text-sm text-[#52635A] mb-6 leading-relaxed">
              An unexpected error interrupted this view. You can reload the workspace to continue safely.
            </p>
            <div className="bg-[#F6FAF7] border border-[#DCE7DF] rounded-xl p-3 text-xs font-mono text-[#15201B] mb-6 break-words max-h-36 overflow-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E7D4F] text-white text-sm font-semibold rounded-xl hover:bg-[#1F5A37] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
