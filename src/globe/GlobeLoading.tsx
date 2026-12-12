import "./globe-loading.css";

export function GlobeLoading({ flat }: { flat: boolean }): JSX.Element {
  return (
    <div className="world-loading" role="status">
      <svg
        viewBox={flat ? "-182 -92 364 184" : "-92 -92 184 184"}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        {flat ? (
          <>
            <rect x="-180" y="-90" width="360" height="180" />
            <path d="M-180 0H180M0 -90V90" />
            <g opacity="0.45">
              {[-150, -120, -90, -60, -30, 30, 60, 90, 120, 150].map((x) => (
                <path key={x} d={`M${x} -90V90`} />
              ))}
              <path d="M-180 -60H180M-180 -30H180M-180 30H180M-180 60H180" />
            </g>
          </>
        ) : (
          <g transform="rotate(14)">
            <circle r="90" />
            <path d="M-90 0H90M0 -90V90" />
            <g opacity="0.45">
              {[15, 30, 45, 60, 75].map((degrees) => {
                const angle = (degrees * Math.PI) / 180;
                const x = 90 * Math.cos(angle);
                const y = 90 * Math.sin(angle);
                return (
                  <g key={degrees}>
                    <ellipse rx={y} ry="90" />
                    <path d={`M${-x} ${y}H${x}M${-x} ${-y}H${x}`} />
                  </g>
                );
              })}
            </g>
          </g>
        )}
      </svg>
      <span>{flat ? "Loading the map…" : "Loading the globe…"}</span>
    </div>
  );
}
