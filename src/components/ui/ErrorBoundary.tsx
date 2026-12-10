import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  scope?: string;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Scoped React error boundary preventing a single section crash from blanking the app.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 p-6 flex flex-col items-start gap-3">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 text-sm font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>{this.props.scope ? `${this.props.scope} crashed` : 'Something went wrong'}</span>
          </div>
          <p className="text-xs font-mono text-red-600 dark:text-red-400">{this.state.message}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Section</span>
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
