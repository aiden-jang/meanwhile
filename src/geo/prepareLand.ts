import type { LandGeometry } from "./land";

function backgroundLand() {
  return new Promise<LandGeometry>((resolve, reject) => {
    const worker = new Worker(new URL("./landWorker.ts", import.meta.url), { type: "module" });
    const timer = setTimeout(failed, 10000);
    function stop() {
      clearTimeout(timer);
      worker.terminate();
    }
    function failed() {
      stop();
      reject(new Error("Land worker unavailable"));
    }
    worker.onmessage = ({ data }: MessageEvent<LandGeometry>) => {
      stop();
      resolve(data);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      failed();
    };
    worker.onmessageerror = failed;
  });
}

export async function prepareLand() {
  try {
    return await backgroundLand();
  } catch {
    // Some browsers allow the page scripts but block dedicated workers.
    const { buildLand } = await import("./land");
    return buildLand();
  }
}
