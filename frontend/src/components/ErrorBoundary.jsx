import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container" style={{ padding: '72px 24px' }}>
          <div className="state-box" role="alert">
            <h3>Something went wrong</h3>
            <p>{this.state.message}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.assign('/')}
            >
              Return home
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
