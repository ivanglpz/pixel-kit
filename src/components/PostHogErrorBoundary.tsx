import posthog from "posthog-js";
import { Component, type ErrorInfo, type ReactNode } from "react";

type PostHogErrorBoundaryProps = {
  children: ReactNode;
};

type PostHogErrorBoundaryState = {
  hasError: boolean;
};

export class PostHogErrorBoundary extends Component<
  PostHogErrorBoundaryProps,
  PostHogErrorBoundaryState
> {
  state: PostHogErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PostHogErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    posthog.captureException(error, {
      component_stack: errorInfo.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      return null;
    }

    return this.props.children;
  }
}
