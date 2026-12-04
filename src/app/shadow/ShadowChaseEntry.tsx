import { useStorySession } from "../observations/StorySession";
import { LuxorCrossing } from "./LuxorCrossing";
import { ShadowChase } from "./ShadowChase";

export function ShadowChaseEntry(props: Parameters<typeof ShadowChase>[0]) {
  const { initial } = useStorySession();
  return initial?.chapter === "luxor-track" ? (
    <LuxorCrossing {...props} initial={initial} />
  ) : (
    <ShadowChase {...props} />
  );
}
