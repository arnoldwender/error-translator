import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-black text-[--neon] flex flex-col items-center justify-center p-6 text-center"
        >
          <p className="text-sm tracking-[2px] uppercase mb-3">
            CRITICAL EMOTIONAL EXCEPTION
          </p>
          <p className="text-xs text-[--neon-text-dim] mb-5 max-w-md">
            Something crashed inside the translator itself. Even error translators have bad days.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="border border-[--neon] px-4 py-2 text-xs tracking-[2px] uppercase text-[--neon] bg-transparent hover:bg-[--neon] hover:text-black transition-colors cursor-pointer"
          >
            REBOOT UI
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
