// Integrate slow frames too, but bound visual motion on returning from a suspended tab.
export function animationDelta(seconds: number): number {
  return Math.max(0, Math.min(seconds, 0.25));
}
