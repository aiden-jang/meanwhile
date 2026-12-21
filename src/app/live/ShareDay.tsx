import { useRef, useState } from "react";
import { dayUrl, readDayLink } from "./dayLink";
import type { Edition } from "./edition";
import { ShareActions, ShareIcon } from "./MomentActions";
import "./day-share.css";

function Preview({ edition }: { edition: Edition }) {
  const url = dayUrl(edition, location.origin);
  if (!readDayLink(new URL(url), Date.now()))
    return <p role="status">This recap can’t be shared. Return to Live and open Earth today again.</p>;
  const date = new Date(edition.at).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
  const title = "Earth today · " + date;
  return (
    <>
      <div className="day-card">
        <img
          src="/share/earth-today.png"
          alt="Earth today. Three stories in 30 seconds."
          width="1200"
          height="630"
        />
        <strong>{title}</strong>
        <small>meanwhile.aidenjang.com</small>
      </div>
      <p>
        Anyone with this link can replay the same three stories, times and sources, even after the live feeds
        change.
      </p>
      <ShareActions payload={{ url, title, text: title }} success="Day shared." />
    </>
  );
}

export function ShareDay({ edition }: { edition: Edition }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="share-day"
        aria-haspopup="dialog"
        ref={trigger}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <ShareIcon />
        Share the day
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="day-share-title"
        className="moment-panel day-share"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <button
            type="button"
            className="live-close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <h2 id="day-share-title">Share the day</h2>
          {open && <Preview edition={edition} />}
        </div>
      </dialog>
    </>
  );
}
