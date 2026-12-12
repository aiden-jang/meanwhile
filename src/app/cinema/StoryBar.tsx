import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { savedVisitKey } from "../visitor/library";
import "./cinema.css";

interface BarProps {
  title: string;
  info: ReactNode;
  infoId?: string;
  back?: ReactNode;
  children?: ReactNode;
  save?: ReactNode;
  shareUrl?: () => string;
}

function StoryAction({ shareUrl, save }: Pick<BarProps, "shareUrl" | "save">) {
  const navigation = useStoryNavigation();
  const [copy, setCopy] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const visit = !shareUrl && !save ? navigation?.current() : null;
  const kept =
    visit && navigation?.library.saved.some((entry) => savedVisitKey(entry) === savedVisitKey(visit));
  const status = saving ? navigation?.library.notice : feedback;
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => {
      setFeedback("");
      setSaving(false);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function act() {
    if (shareUrl) {
      const link = shareUrl();
      try {
        await navigator.clipboard.writeText(link);
        setFeedback("Link copied.");
        setCopy("");
      } catch {
        setCopy(link);
      }
      return;
    }
    const current = navigation?.current();
    if (!current || !navigation) return;
    const previous = navigation.library.saved.find(
      (entry) => savedVisitKey(entry) === savedVisitKey(current),
    );
    await navigation.library.save({ ...current, ...(previous?.note ? { note: previous.note } : {}) });
    setSaving(true);
  }
  if (!save && !shareUrl && !visit) return null;
  const label = shareUrl ? "Copy link to this view" : kept ? "Update bookmark" : "Bookmark this view";
  return (
    <div className="cinema-mark" data-bookmarked={kept || undefined}>
      {save ?? <button type="button" aria-label={label} title={label} onClick={act} />}
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        {shareUrl ? (
          <path d="M9 15l6-6m-5 0 3-3a4.25 4.25 0 0 1 6 6l-3 3m-2 0-3 3a4.25 4.25 0 0 1-6-6l3-3" />
        ) : (
          <path d="M6 3h12v18l-6-4-6 4Z" />
        )}
      </svg>
      <span className="cinema-message" role="status">
        {status}
      </span>
      {copy && (
        <input
          className="cinema-message"
          aria-label="Copy this link"
          readOnly
          value={copy}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setCopy("")}
        />
      )}
    </div>
  );
}

export function StoryBar({ title, info, infoId, back, children, ...action }: BarProps) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const navigation = useStoryNavigation();
  return (
    <div className="cinema-bar">
      <div className="cinema-home">
        {back ?? <button type="button" aria-label="Browse stories" onClick={() => navigation?.browse()} />}
        <span aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 28 28">
            <path fill="currentColor" d="M17.2 2.9A7.3 7.3 0 0 0 25 14 11.5 11.5 0 1 1 17.2 2.9Z" />
            <circle cx="21.4" cy="6.5" r="2.4" fill="#ffbd95" />
          </svg>
          <b>
            meanwhile<span>.</span>
          </b>
        </span>
      </div>
      <span className="cinema-crumb">{title}</span>
      {children}
      <button
        type="button"
        className="cinema-info"
        id={infoId}
        aria-label="About the data"
        title="About the data"
        aria-haspopup="dialog"
        onClick={() => dialogue.current?.showModal()}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M12 11v6m0-10v.3" />
        </svg>
      </button>
      <StoryAction {...action} />
      <dialog
        data-descent-reading=""
        data-restore-focus=""
        ref={dialogue}
        aria-labelledby={heading}
        className="cinema-sources"
        onCancel={(event) => event.stopPropagation()}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogue.current?.close();
        }}
      >
        <div>
          <div className="cinema-source-title">
            <h2 id={heading}>{title}</h2>
            <button type="button" aria-label="Close information" onClick={() => dialogue.current?.close()}>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M6 18 18 6" />
              </svg>
            </button>
          </div>
          {info}
        </div>
      </dialog>
    </div>
  );
}
