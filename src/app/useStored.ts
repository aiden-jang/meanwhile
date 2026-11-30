import { useCallback, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { store, stored } from "./stored";

type SavedPreference<T> = [value: T, save: Dispatch<SetStateAction<T>>, restore: Dispatch<SetStateAction<T>>];

function useSaved<T>(key: string, initial: () => T, encode: (value: T) => string): SavedPreference<T> {
  const [value, setValue] = useState(initial);
  const latest = useRef(value);
  // Write only on an explicit choice so visiting a link or returning through history cannot save its view.
  const restore = useCallback(
    (action: SetStateAction<T>, remember = false) => {
      const next = typeof action === "function" ? (action as (prev: T) => T)(latest.current) : action;
      latest.current = next;
      if (remember) store(key, encode(next));
      setValue(next);
    },
    [key, encode],
  );
  const save = useCallback<Dispatch<SetStateAction<T>>>((action) => restore(action, true), [restore]);
  return [value, save, restore];
}

/* Module scope, so each is the same function on every render and the setter above can name it. */
const asFlag = (on: boolean): string => (on ? "1" : "0");
const asNumber = (n: number): string => String(n);
const asName = (name: string): string => name;

/** A switch. `whenUnset` is what it means for the preference never to have been written. */
export function useStoredFlag(key: string, whenUnset: boolean, override?: boolean): SavedPreference<boolean> {
  return useSaved(key, () => override ?? (whenUnset ? stored(key) !== "0" : stored(key) === "1"), asFlag);
}

/** A measurement. `bound` is applied on the way in as well, so a stored value out of range comes back inside it. */
export function useStoredNumber(
  key: string,
  fallback: number,
  bound: (n: number) => number = (n) => n,
): SavedPreference<number> {
  return useSaved(
    key,
    () => {
      const saved = stored(key);
      const value = saved === null || saved.trim() === "" ? fallback : Number(saved);
      return bound(Number.isFinite(value) ? value : fallback);
    },
    asNumber,
  );
}

/** One of a fixed set of names, such as a colour ramp. */
export function useStoredName<T extends string>(
  key: string,
  fallback: T,
  choices: readonly T[],
  override?: T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, save] = useSaved(
    key,
    () => {
      const value = override ?? stored(key);
      return choices.includes(value as T) ? (value as T) : fallback;
    },
    asName,
  );
  return [value, save];
}
