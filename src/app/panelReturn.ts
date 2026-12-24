export interface PanelReturn {
  scrollTarget: string;
  scroll: number;
  focus: string;
  fallback?: string;
  rowOffset?: number | undefined;
}

export function catalogueRowOffset(panel: HTMLElement | null, focus: string) {
  const row = document.getElementById(focus);
  if (!panel || !panel.contains(row) || !row?.closest(".story-results")) return;
  return row.getBoundingClientRect().top - panel.getBoundingClientRect().top;
}

export function restorePanel(saved: PanelReturn) {
  const panel = document.getElementById(saved.scrollTarget);
  if (!panel?.getClientRects().length) {
    const outside = document.getElementById(saved.focus);
    if (outside?.getClientRects().length) outside.focus({ preventScroll: true });
    return;
  }
  const overlay = document.querySelector<HTMLDialogElement>(
    "#saved-observations[open], #observatory-find[open]",
  );
  if (overlay && !overlay.contains(panel)) {
    // The open dialog restores its own row. The underlying rail still needs its saved offset.
    panel.scrollTo(0, saved.scroll);
    return;
  }
  const candidates = [saved.focus, saved.fallback, saved.scrollTarget].map((id) =>
    id ? document.getElementById(id) : null,
  );
  const disclosure = candidates[0]?.closest<HTMLDetailsElement | HTMLDialogElement>(
    ":is(details, dialog)[data-restore-focus]:not([open])",
  );
  if (disclosure && panel.contains(disclosure)) {
    if ("showModal" in disclosure) disclosure.showModal();
    else if (disclosure.getClientRects().length) disclosure.open = true;
  }
  const target = candidates.find(
    (element) => element?.getClientRects().length && !element.hasAttribute("disabled"),
  );
  target?.focus({ preventScroll: !disclosure || !("showModal" in disclosure) });
  // A newly recorded Continue row can change the height above the selected story.
  const offset = saved.rowOffset;
  if (target?.id === saved.focus && offset !== undefined && panel.contains(target)) {
    const align = () => {
      panel.scrollTop += target.getBoundingClientRect().top - panel.getBoundingClientRect().top - offset;
    };
    align();
    return () => {
      if (document.activeElement === target && panel.contains(target)) align();
    };
  }
  panel.scrollTo(0, saved.scroll);
}

// A loading panel may not contain the intended control or be tall enough for the saved scroll.
export function afterPanelLoad(target: string, restore: () => void) {
  const rail = target === "chrome-rail";
  const pending = rail
    ? "#chrome-rail [data-explorer-loading]"
    : "[data-observatory-loading], .replay-region .story-loading";
  const stage = rail || target === "observatory-intro" ? document.querySelector(".zones") : null;
  if (!stage?.querySelector(pending)) {
    restore();
    return;
  }
  const input = new AbortController();
  let frame = 0;
  const changes = new MutationObserver(() => {
    if (stage.querySelector(pending)) return;
    changes.disconnect();
    frame = requestAnimationFrame(() => {
      cancel();
      if (stage.querySelector(rail ? "#chrome-rail:not([hidden]) .explorer-tabs" : "#observatory-intro"))
        restore();
    });
  });
  const cancel = () => {
    cancelAnimationFrame(frame);
    changes.disconnect();
    input.abort();
  };
  changes.observe(stage, { childList: true, subtree: true });
  for (const event of ["pointerdown", "wheel", "keydown", "popstate"])
    window.addEventListener(event, cancel, { capture: true, passive: true, signal: input.signal });
  return cancel;
}
