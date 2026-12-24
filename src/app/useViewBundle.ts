import { useLayoutEffect, useState } from "react";

type Bundle<T> = { view: T; error?: never } | { view?: never; error: Error };

// Returning to a downloaded view must restore its controls in the same render as the navigation.
export function createViewBundle<T>(load: () => Promise<T>) {
  let cached: Bundle<T> | undefined;
  return function useViewBundle(active = true) {
    const [bundle, setBundle] = useState(cached);
    useLayoutEffect(() => {
      if (!active || bundle) return;
      let current = true;
      void load().then(
        (view) => {
          cached = { view };
          if (current) setBundle(cached);
        },
        (error: Error) => {
          if (current) setBundle({ error });
        },
      );
      return () => {
        current = false;
      };
    }, [active, bundle]);
    return bundle;
  };
}
