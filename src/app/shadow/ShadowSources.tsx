import { elementsSource, pathSource } from "./pathData";

export function ShadowSources() {
  return (
    <details className="shadow-sources">
      <summary>Sources &amp; viewing safety</summary>
      <p className="observation-note">
        Eclipse Predictions by Fred Espenak, NASA’s GSFC. The globe follows NASA’s two-minute path samples.
        City estimates use NASA’s Besselian elements at sea level with a geometric horizon. The corona
        illustration is schematic. Use NASA’s guidance for safe viewing.
      </p>
      <div className="shadow-links">
        <a href={pathSource} target="_blank" rel="noreferrer">
          NASA path table
        </a>
        <a href={elementsSource} target="_blank" rel="noreferrer">
          NASA prediction map
        </a>
        <a
          href="https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/"
          target="_blank"
          rel="noreferrer"
        >
          NASA viewing safety
        </a>
      </div>
    </details>
  );
}
