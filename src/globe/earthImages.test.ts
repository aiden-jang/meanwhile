import { afterEach, expect, test, vi } from "vitest";
import { earthImages, preloadEarthImages, takeEarthImage } from "./earthImages";

function setup(saveData = false) {
  const requests: { src: string; crossOrigin: string; complete: boolean; naturalWidth: number }[] = [];
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("navigator", { connection: { saveData } });
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      crossOrigin = "";
      complete = true;
      naturalWidth = 2048;
      constructor() {
        requests.push(this);
      }
    },
  );
  return requests;
}

afterEach(() => vi.unstubAllGlobals());

test("the renderer can take ready phone images once and never use them for a larger view", () => {
  const requests = setup();
  const stop = preloadEarthImages();
  const { terrain, lights } = earthImages(true);
  expect(requests.map((image) => image.src)).toEqual([terrain, lights]);
  expect(requests[0]!.crossOrigin).toBe("anonymous");
  expect(takeEarthImage(earthImages(false).terrain)).toBeUndefined();
  expect(takeEarthImage(terrain)).toBe(requests[0]);
  expect(takeEarthImage(terrain)).toBeUndefined();
  stop?.();
  expect(takeEarthImage(lights)).toBeUndefined();
});

test("data saving skips warmup and failed or incomplete images leave the normal loader in charge", () => {
  const skipped = setup(true);
  expect(preloadEarthImages()).toBeUndefined();
  expect(skipped).toHaveLength(0);
  const requests = setup();
  const stop = preloadEarthImages();
  requests[0]!.complete = false;
  requests[1]!.naturalWidth = 0;
  for (const url of Object.values(earthImages())) expect(takeEarthImage(url)).toBeUndefined();
  stop?.();
});
