import { StoryThumbnail } from "../StoryThumbnail";
import { storyById } from "../storyIndex";

export function Shot({
  id,
  art,
  title,
  detail,
  show,
  remove,
}: {
  id: string;
  art?: string;
  title: string;
  detail: string;
  show: () => void;
  remove?: () => void;
}) {
  return (
    <div className="live-shot">
      <button type="button" id={id} onClick={show}>
        {art === "day" ? <img src="/share/earth-today.png" alt="" /> : art && <StoryThumbnail id={art} />}
        <span>
          {art && <small>{detail}</small>}
          <b>{title}</b>
          {!art && <small>{detail}</small>}
        </span>
        <em aria-hidden="true">↗</em>
      </button>
      {remove && (
        <button type="button" className="live-remove" aria-label={"Remove " + title} onClick={remove}>
          ×
        </button>
      )}
    </div>
  );
}

export function LiveCover({
  id,
  caption,
  show,
  trigger,
}: {
  id: string;
  caption: string;
  show: () => void;
  trigger: string;
}) {
  return (
    <button type="button" className="live-cover" id={trigger} onClick={show}>
      <StoryThumbnail id={id} featured />
      <small>{caption}</small>
      <b>
        {storyById(id)?.title} <em aria-hidden="true">→</em>
      </b>
    </button>
  );
}
