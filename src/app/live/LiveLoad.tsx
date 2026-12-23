import { Component, Suspense, type ReactNode } from "react";

type Props = { children: ReactNode } & ({ inline: true } | { inline?: false; back: () => void });

export class LiveLoad extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const content = this.state.failed ? (
      <>
        <p id="live-title" role="alert">
          This view couldn’t load. Check your connection and reload to try again.
        </p>
        <button className="live-take" onClick={() => location.reload()}>
          Reload
        </button>
      </>
    ) : (
      <p role="status" id="live-title">
        Loading…
      </p>
    );
    const fallback = this.props.inline ? (
      content
    ) : (
      <section className="live-opening">
        <div className="live-feature">
          {content}
          <button type="button" onClick={this.props.back}>
            Back to Live
          </button>
        </div>
      </section>
    );
    return this.state.failed ? fallback : <Suspense fallback={fallback}>{this.props.children}</Suspense>;
  }
}
