const messages = {
  download: {
    title: "The globe couldn’t load.",
    detail: "You can keep exploring or reload the page to try again.",
  },
  startup: {
    title: "The globe could not start.",
    detail: "Your browser may have WebGL disabled. You can still explore the recent events and filters.",
  },
  lost: {
    title: "The globe’s graphics were interrupted.",
    detail: "Your view and layer choices are kept. Restore the graphics to continue.",
  },
};

export function GlobeUnavailable({
  onRetry,
  reason,
}: {
  onRetry: () => void;
  reason: keyof typeof messages;
}): JSX.Element {
  const { title, detail } = messages[reason];
  return (
    <div
      role="status"
      className="globe-unavailable absolute inset-0 z-[1] flex flex-col items-center justify-center gap-3 bg-void px-6 text-center text-dim"
    >
      <p className="text-[14px]">{title}</p>
      <p className="max-w-[30ch] text-[12px] text-faint">{detail}</p>
      <button
        type="button"
        className="min-h-[44px] cursor-pointer rounded-md border border-hairline px-4 py-2 text-[12px] hover:bg-raised hover:text-ink"
        onClick={onRetry}
      >
        Try the globe again
      </button>
    </div>
  );
}
