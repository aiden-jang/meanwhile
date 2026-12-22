import type { SearchStory } from "../storyIndex";
import { recommendations } from "./recommendations";
import { LiveCover, Shot } from "./LiveCard";
export function Discovery({
  now,
  history,
  tab,
  pick,
  preview,
}: {
  now: number;
  history: string[];
  tab: number;
  pick: (n: number) => void;
  preview: (id: string, story: SearchStory) => void;
}) {
  const [hero, ...more] = recommendations(now, tab, history);
  return (
    <>
      <div className="live-filter">
        {["Today", "This week", "For you"].map((name, i) => (
          <button key={name} aria-pressed={i === tab} onClick={() => pick(i)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 2 && (
        <p>
          {history.length
            ? "Based on stories you’ve visited on this device."
            : "Explore a story to personalize these picks on this device."}
        </p>
      )}
      <LiveCover
        id={hero.story.id}
        trigger="discover-cover"
        caption={hero.detail}
        show={() => preview("discover-cover", hero.story)}
      />
      {more.map(({ story, detail }) => (
        <Shot
          key={story.id}
          id={"discover-" + story.id}
          title={story.title}
          art={story.id}
          detail={detail}
          show={() => preview("discover-" + story.id, story)}
        />
      ))}
      <button className="live-line" onClick={() => pick(-1)}>
        Search all stories <em>↗</em>
      </button>
    </>
  );
}
