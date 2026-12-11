import type { ReactNode } from "react";
import { LayerVisibility } from "./LayerCatalogue";
import { hasLayerExample } from "./LayerExample";
import { LayerIcon } from "./LayerIcon";
import { layerMetadata } from "./layerMetadata";
import { mapLayerNames, type MapLayer } from "./layerVisibility";
import "./detail-panel.css";

export function LayerInspectorHeading({
  layer,
  compact = false,
  onBack,
  backLabel,
  enabled,
  disabled,
  onToggle,
  children,
}: {
  layer: MapLayer;
  compact?: boolean;
  onBack: () => void;
  backLabel: string;
  enabled: boolean;
  disabled: boolean;
  onToggle: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <>
      <header className="detail-panel-heading layer-inspector-return" data-field-radar={compact || undefined}>
        <h2 id="layer-inspector-title" tabIndex={-1}>
          {layer !== "radar" && hasLayerExample(layer) && <LayerIcon layer={layer} />}
          {mapLayerNames[layer]}
        </h2>
        {compact && <LayerVisibility layer={layer} on={enabled} disabled={disabled} onChange={onToggle} />}
        <button type="button" className="reading-back" onClick={onBack}>
          {backLabel}
        </button>
      </header>
      <div className="layer-inspector-heading">
        <div>
          {compact ? (
            <>
              <p className="field-radar-source">RainViewer composites</p>
              <span className="field-coverage-key">
                <span className="sr-only">Striped areas: </span>No listed coverage
              </span>
            </>
          ) : (
            <>
              <p>{layerMetadata[layer].coverage}</p>
              <LayerVisibility layer={layer} on={enabled} disabled={disabled} onChange={onToggle} />
            </>
          )}
        </div>
        {children}
      </div>
    </>
  );
}
