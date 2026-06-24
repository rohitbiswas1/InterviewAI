import React from 'react';

type State = { hasError: boolean; error?: Error };

export default class ErrorBoundary extends React.Component<React.PropsWithChildren<{}>, State> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    // TODO: send to monitoring service
    // eslint-disable-next-line no-console
    console.error('Uncaught error in React tree', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-3xl mx-auto">
          <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
          <p className="mb-4 text-sm text-slate-500">An unexpected error occurred. Try refreshing the page or restarting the app.</p>
          <div className="flex gap-2">
            <button className="px-3 py-2 rounded bg-violet-600 text-white" onClick={() => window.location.reload()}>Reload</button>
            <button className="px-3 py-2 rounded border" onClick={() => this.setState({ hasError: false, error: undefined })}>Dismiss</button>
          </div>
        </div>
      );
    }

    return this.props.children as any;
  }
}
