export function watchMinute(update: (now: number) => void) {
  let timer: number;
  function refresh() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now();
    timer = window.setTimeout(refresh, 60_000 - (now % 60_000));
    update(now);
  }
  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}
