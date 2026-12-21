import type { PassageCamera } from "./tonga/passageSurface";
import { fijiApproach } from "../globe/fijiApproach";
import { DEFAULT_CAMERA } from "../globe/framing";
import { useCallback, useEffect, useRef } from "react";
import type { FlyTo } from "../globe/cameraTarget";
import type { CameraState } from "../globe/controls";
import type { Permalink } from "./permalink";
import { mayLocateInitially } from "./location/position";
import { requestApproximateLocation } from "./location/approximate";

export function flyToEvent(fly: FlyTo, point: Pick<CameraState, "lon" | "lat">, zoom: number, lift = 0) {
  fly(point.lon, point.lat, zoom, lift, "event");
}

export function useGlobeCamera(
  shared: Partial<Permalink>,
  setReady: (ready: boolean) => void,
  featured: boolean,
) {
  const world = useRef<PassageCamera | null>(null);
  const flyTo = useRef<FlyTo>(() => {});
  const home = useRef<CameraState>({ ...DEFAULT_CAMERA });
  const untouched = useRef(!featured);
  const stopLocation = useRef<() => void>(() => {});
  const flight = useRef<FlyTo | null>(null);
  const framedExplore =
    shared.presentation === "explore" &&
    shared.lon !== undefined &&
    shared.lat !== undefined &&
    shared.zoom !== undefined;
  const entry = shared.descent !== undefined ? fijiApproach(!!shared.flat) : DEFAULT_CAMERA;
  const camera = useRef<CameraState>({
    lon: shared.lon ?? entry.lon,
    lat: shared.lat ?? entry.lat,
    zoom: shared.zoom ?? entry.zoom,
  });
  const read = useRef(() => camera.current);
  useEffect(() => {
    if (featured || !untouched.current || !mayLocateInitially(shared)) return;
    const stop = requestApproximateLocation((point) => {
      home.current = { ...point, zoom: DEFAULT_CAMERA.zoom };
      camera.current = home.current;
      flight.current?.(point.lon, point.lat, home.current.zoom);
    });
    stopLocation.current = stop;
    return stop;
  }, [featured, shared]);
  const onReady = useCallback(
    (fly: FlyTo | null, current?: () => CameraState, scene?: PassageCamera) => {
      world.current = scene ?? null;
      if (!fly || !current) {
        setReady(false);
        return false;
      }
      flight.current = fly;
      flyTo.current = (...args) => {
        untouched.current = false;
        stopLocation.current();
        fly(...args);
        camera.current = current();
      };
      read.current = current;
      setReady(true);
      // Explore opens ready for picking. The Observatory keeps its approach to the shared viewpoint.
      if ((framedExplore || shared.descent !== undefined) && scene) {
        scene.controls.setView(camera.current);
        return true;
      }
      fly(camera.current.lon, camera.current.lat, camera.current.zoom);
      return false;
    },
    [framedExplore, setReady, shared.descent],
  );
  return { flyTo, camera, read, onReady, home, world };
}

export function explorerCamera(
  read: { readonly current: () => CameraState },
  flyTo: { readonly current: FlyTo },
  flat: boolean,
  restoreFlat: (flat: boolean) => void,
) {
  return {
    flat,
    read: () => read.current(),
    restore: (saved: CameraState, map?: boolean) => {
      if (map !== undefined && map !== flat) restoreFlat(map);
      flyTo.current(saved.lon, saved.lat, saved.zoom);
    },
  };
}
