export function dismissInstrument(id: string, close: () => void) {
  const panel = document.getElementById(id);
  if (
    !(panel instanceof HTMLDialogElement) ||
    !panel.open ||
    !panel.animate ||
    document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    close();
    return;
  }
  if (panel.hasAttribute("data-dismissing")) return;
  const { opacity, transform } = getComputedStyle(panel);
  panel.setAttribute("data-dismissing", "");
  const distance = matchMedia("(max-width: 650px)").matches ? "translateY(9px)" : "translateY(-6px)";
  const exit = panel.animate(
    [
      { opacity, transform },
      { opacity: 0, transform: distance },
    ],
    { duration: 145, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
  );
  const finish = () => {
    panel.removeAttribute("data-dismissing");
    if (panel.isConnected && panel.open) close();
  };
  void exit.finished.then(finish, finish);
}
