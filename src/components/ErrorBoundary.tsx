import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    if (readable.startsWith('{') && readable.includes('"operationType"')) {
      try {
        const parsed = JSON.parse(readable) as { error?: string; operationType?: string; path?: string };
        readable = parsed.error || 'A database permission or connectivity error occurred.';
      } catch {
        readable = 'A database permission or connectivity error occurred.';
      }
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application boundary caught error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F8F7] p-6">
          <div className="max-w-md w-full bg-white border border-[#E6E6E2] rounded-xl p-8 text-center space-y-4">
            <h1 className="text-lg font-bold text-[#101214]">Something went wrong</h1>
            <p className="text-sm text-[#4B5563] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
