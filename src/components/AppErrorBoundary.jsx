import { Component } from 'react';
import { RefreshCw } from 'lucide-react';
import { Btn } from './ui';

class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    this.props.onError?.(error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-sage p-6">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full text-center space-y-4">
          <h2 className="text-lg font-bold text-ink">Something went wrong</h2>
          <p className="text-sm text-gray-500">
            An unexpected error occurred. Please reload the page and try again.
          </p>
          <Btn onClick={this.handleReload} className="mx-auto">
            <RefreshCw className="w-4 h-4" />
            Reload
          </Btn>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
