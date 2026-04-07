import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReload = () => {
    // Clear caches and reload
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs =>
        regs.forEach(r => r.unregister())
      );
    }
    caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
    window.location.reload();
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0D1520] p-6">
          <div className="max-w-md w-full rounded-xl border border-white/10 bg-[#0A1628] p-8 text-center shadow-xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-7 w-7 text-destructive" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-sm text-white/60 mb-6">
              The app encountered an unexpected error. This is usually fixed by refreshing.
            </p>
            <div className="flex flex-col gap-3">
              <Button onClick={this.handleRetry} variant="outline" className="w-full">
                Try Again
              </Button>
              <Button onClick={this.handleReload} className="w-full bg-primary hover:bg-primary/90">
                <RefreshCw className="w-4 h-4 mr-2" />
                Clear Cache & Reload
              </Button>
            </div>
            {this.state.error && (
              <p className="mt-4 text-xs text-white/30 break-all">
                {this.state.error.message}
              </p>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
