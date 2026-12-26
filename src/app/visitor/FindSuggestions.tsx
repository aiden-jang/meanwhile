const examples = [
  {
    query: "Tokyo",
    kind: "City",
    icon: "M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  },
  {
    query: "Storm radar",
    kind: "Layer",
    icon: "M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l7-7",
  },
  {
    query: "Ice in Motion",
    kind: "Journey",
    icon: "M7 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 0h10a3 3 0 1 1 0 6H7a3 3 0 1 0 0 6h10m0 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
  },
];

export function FindSuggestions({ onSelect }: { onSelect: (query: string) => void }) {
  return (
    <div className="find-examples" aria-label="Search examples">
      {examples.map(({ query: example, kind, icon }) => (
        <button key={example} type="button" onClick={() => onSelect(example)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d={icon} />
          </svg>
          {example}
          <small aria-hidden="true">{kind}</small>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M13 13 3 3m0 8V3h8" />
          </svg>
        </button>
      ))}
    </div>
  );
}
