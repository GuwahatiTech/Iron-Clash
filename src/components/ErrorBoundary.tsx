import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-[100dvh] flex items-center justify-center bg-[#080b14] text-slate-100 p-6">
          <div className="arcade-panel max-w-md w-full p-6 flex flex-col items-center gap-4 text-center">
            <h1 className="font-arcade-display text-3xl text-amber-400">SYSTEM ERROR</h1>
            <p className="font-arcade-mono text-xs text-slate-300 break-words max-h-32 overflow-y-auto">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="arcade-bevel-btn px-6 py-2 bg-amber-400 text-slate-950 font-arcade-display text-xl border-2 border-amber-200 cursor-pointer"
            >
              RELOAD GAME
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
