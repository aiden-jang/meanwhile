import { SceneStoryPicker } from "./SceneStoryPicker";

export const fijiPickerTrigger = "fiji-story-picker";

export type FijiStory = "pacific" | "float" | "seafloor";

const stories = [
  { id: "fiji", title: "Beneath Fiji", detail: "Two deep earthquakes" },
  { id: "pacific", title: "Through the Pacific", detail: "Descend at Station ALOHA" },
  { id: "float", title: "Float Dive", detail: "Follow a drifting instrument" },
  { id: "seafloor", title: "Seafloor Flight", detail: "Cross the Mariana Trench" },
] as const;

export function FijiStoryPicker({
  onChoose,
  unavailable,
}: {
  onChoose: (story: FijiStory, opener: HTMLButtonElement) => void;
  unavailable: string | null;
}) {
  return (
    <SceneStoryPicker
      label="Below the Surface"
      buttonLabel="Below the Surface"
      theme="depth"
      trigger={fijiPickerTrigger}
      panelId="fiji-stories"
      stories={stories}
      current="fiji"
      unavailable={unavailable}
      onChoose={(id, opener) => {
        if (id !== "fiji") onChoose(id, opener);
      }}
    />
  );
}
