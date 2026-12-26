import "./wordmark.css";

export function WordmarkSymbol({ className = "wordmark-symbol" }: { className?: string }) {
  return (
    <svg className={className} width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <g transform="rotate(-28 16 16)" fill="none" stroke="currentColor" strokeWidth="1.65">
        <circle cx="16" cy="16" r="13" />
        <ellipse cx="16" cy="16" rx="6.5" ry="13" />
        <path d="M3 16h26M5.5 8.5q10.5 4 21 0M5.5 23.5q10.5-4 21 0" />
      </g>
    </svg>
  );
}

export function Wordmark({ onHome }: { onHome: () => void }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onHome}
      aria-label="meanwhile. Earth, ocean & sky, back to the Observatory"
      className="wordmark"
    >
      <WordmarkSymbol />
      <span className="wordmark-name">meanwhile.</span>
    </button>
  );
}
