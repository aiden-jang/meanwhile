// See ARCHITECTURE.md#srcappstoredts for migration order.
export const PREFIX = "meanwhile.user.";

export function stored(key: string): string | null {
  try {
    const current = localStorage.getItem(PREFIX + key);
    if (current !== null) return current;
    const legacy = localStorage.getItem("eif." + key) ?? localStorage.getItem("firstmotion." + key);
    if (legacy !== null) store(key, legacy);
    return legacy;
  } catch {
    return null;
  }
}

export function store(key: string, value: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    // A refused write stays usable in memory.
    return false;
  }
}
