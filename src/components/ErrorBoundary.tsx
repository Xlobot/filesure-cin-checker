import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unexpected UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center px-6 py-16 text-[#141413]">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em]">
            Something went wrong
          </h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#4A4A44]">
            The page hit an unexpected error while rendering your results. Reloading clears the state safely — nothing was uploaded.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-[5px] bg-[#0B3D91] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#082E6E] cursor-pointer"
          >
            Reload page
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
