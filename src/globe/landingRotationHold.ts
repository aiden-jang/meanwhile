const listeners = new Set<() => void>();
let holds = 0;

export function landingRotationHeld() {
  return holds > 0;
}

export function onLandingHoldChange(wake: () => void) {
  listeners.add(wake);
  return () => listeners.delete(wake);
}

export function holdLandingRotation() {
  holds++;
  for (const wake of listeners) wake();
  return () => {
    holds--;
    for (const wake of listeners) wake();
  };
}
