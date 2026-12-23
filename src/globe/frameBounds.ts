export function sceneBleed(element: HTMLElement): number {
  const style = getComputedStyle(element);
  const landing = Number(style.getPropertyValue("--landing-sky-bleed"));
  const panel = parseFloat(style.getPropertyValue("--scene-left-bleed"));
  return panel || (landing * document.documentElement.clientWidth) / 100 || 0;
}

export function globeFramingRect(element: HTMLElement): DOMRect {
  const rect = element.getBoundingClientRect();
  const bleed = element.clientWidth ? (sceneBleed(element) * rect.width) / element.clientWidth : 0;
  return bleed ? new DOMRect(rect.x + bleed, rect.y, rect.width - bleed, rect.height) : rect;
}
