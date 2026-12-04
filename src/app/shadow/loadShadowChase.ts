import type { ShadowChaseEntry } from "./ShadowChaseEntry";

let prepared: typeof ShadowChaseEntry | undefined;

export const preparedShadowChase = () => prepared;

export async function loadShadowChase() {
  const { ShadowChaseEntry } = await import("./ShadowChaseEntry");
  prepared = ShadowChaseEntry;
  return { default: ShadowChaseEntry };
}
