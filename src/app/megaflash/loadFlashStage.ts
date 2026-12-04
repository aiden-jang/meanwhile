import type { MegaflashStage } from "./MegaflashStage";

let prepared: typeof MegaflashStage | undefined;

export const preparedFlashStage = () => prepared;

export async function loadFlashStage() {
  const { MegaflashStage } = await import("./MegaflashStage");
  prepared = MegaflashStage;
  return { default: MegaflashStage };
}
