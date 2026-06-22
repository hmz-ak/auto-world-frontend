import { Component, ErrorInfo, ReactNode } from 'react';
import { Result } from 'antd';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    this.setState({ hasError: true });
  }

  render() {
    if (this.state.hasError) {
      return <Result status="error" title="Something went wrong" subTitle="Please refresh and try again." />;
    }

    return this.props.children;
  }
}
