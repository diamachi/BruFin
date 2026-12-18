/**
 * Catches React render failures and presents recovery actions, including reload and a confirmed local-data reset.
 */
import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { clearAllData } from '../utils/storage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  /** Initialize the recovery screen in its normal, error-free state. */
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  /** Switch to the fallback UI when React reports a descendant render failure. */
  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  /** Capture the component stack for debugging after React catches an error. */
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  /** Reload the document to recreate application state from persisted data. */
  handleReload = () => {
    window.location.reload();
  };

  /** Ask for confirmation, clear local BruFin data, and reload; surface storage failures instead of silently continuing. */
  handleReset = async () => {
    if (confirm('Reset BruFin and permanently delete its saved financial data on this device? Other sites’ data will be kept.')) {
      try {
        await clearAllData();
        window.location.reload();
      } catch (error) {
        console.error('Could not reset local data', error);
        alert('BruFin could not reset its local database. Please try again.');
      }
    }
  };

  /** Render children normally, or display the recovery controls when an error has been captured. */
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-on-dark)] flex items-center justify-center p-6 font-sans">
          <div className="w-full max-w-md bg-white dark:bg-[var(--brufin-surface)] border-2 border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-3xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Something went wrong
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                An unexpected error prevented the page from rendering properly.
              </p>
            </div>

            {this.state.error && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-rose-200 dark:border-rose-900/60 text-left overflow-x-auto text-xs font-mono text-rose-600 dark:text-rose-400">
                <p className="font-bold">{this.state.error.name}: {this.state.error.message}</p>
                {this.state.error.stack && (
                  <p className="mt-1 text-xs text-slate-400 whitespace-pre-wrap break-words">
                    {this.state.error.stack.split('\n').slice(0, 4).join('\n')}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={this.handleReload}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white font-black text-xs shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>

              <button
                onClick={this.handleReset}
                className="py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-[var(--brufin-surface-alt)] hover:bg-rose-50 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-xs font-bold transition-all flex items-center gap-1"
                title="Reset cache and data"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
