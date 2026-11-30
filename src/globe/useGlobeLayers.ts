import { useEffect, useLayoutEffect } from "react";
import type { GlobeProps } from "./GlobeProps";

type Values = Required<
  Pick<
    GlobeProps,
    | "ramp"
    | "depthSink"
    | "cutaway"
    | "figures"
    | "moment"
    | "slab"
    | "aurora"
    | "marks"
    | "globePresentation"
    | "inspection"
  >
>;
type Slot<T> = { readonly current: T };
export type GlobeLayerBindings = {
  [K in keyof Values]: (value: Values[K]) => void;
};

export function applyGlobeLayers(bindings: GlobeLayerBindings, values: Values): void {
  const apply = <K extends keyof Values>(key: K) => bindings[key](values[key]);
  for (const key of Object.keys(bindings) as (keyof Values)[]) apply(key);
}

export function useGlobeLayers(
  values: Values,
  bindings: Slot<GlobeLayerBindings | null>,
  wake: Slot<() => void>,
): void {
  const { ramp, depthSink, cutaway, figures, moment, slab, aurora, marks, globePresentation, inspection } =
    values;
  useEffect(() => {
    bindings.current?.ramp(ramp);
  }, [ramp, bindings]);
  useEffect(() => {
    bindings.current?.depthSink(depthSink);
  }, [depthSink, bindings]);
  useLayoutEffect(() => {
    bindings.current?.cutaway(cutaway);
  }, [cutaway, bindings]);
  // Lazy tables and displayed-time changes must wake the sleeping renderer.
  useEffect(() => {
    bindings.current?.figures(figures);
  }, [figures, bindings]);
  useLayoutEffect(() => {
    bindings.current?.aurora(aurora);
  }, [aurora, bindings]);
  useLayoutEffect(() => {
    bindings.current?.moment(moment);
  }, [moment, bindings]);
  useLayoutEffect(() => {
    bindings.current?.inspection(inspection);
    if (!inspection) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => wake.current();
    const unsubscribe = inspection.subscribe(onChange);
    motion.addEventListener("change", onChange);
    return () => {
      unsubscribe();
      motion.removeEventListener("change", onChange);
    };
  }, [inspection, bindings, wake]);
  useEffect(() => {
    bindings.current?.slab(slab);
  }, [slab, bindings]);
  useEffect(() => {
    bindings.current?.marks(marks);
  }, [marks, bindings]);
  useLayoutEffect(() => {
    bindings.current?.globePresentation(globePresentation);
    if (
      globePresentation &&
      typeof globePresentation === "object" &&
      "kind" in globePresentation &&
      globePresentation.kind === "float-dive"
    ) {
      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const onChange = () => wake.current();
      const unsubscribe = globePresentation.subscribe(onChange);
      motion.addEventListener("change", onChange);
      return () => {
        unsubscribe();
        motion.removeEventListener("change", onChange);
      };
    }
  }, [globePresentation, bindings, wake]);
}
