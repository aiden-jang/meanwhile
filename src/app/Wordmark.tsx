import "./wordmark.css";

export function Wordmark({ onHome }: { onHome: () => void }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onHome}
      aria-label="meanwhile. Earth, ocean & sky, back to the Observatory"
      className="wordmark"
    >
      <svg className="wordmark-symbol" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M19.5 4.9A11.6 11.6 0 1 0 26.7 19a12.3 12.3 0 0 1-7.2-14.1Z" fill="currentColor" />
        <path d="M3 23.8c4.5 1.9 16.8-4.3 23.2-11.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="26.7" cy="7" r="2.2" fill="currentColor" />
      </svg>
      <span className="wordmark-name">meanwhile.</span>
    </button>
  );
}
