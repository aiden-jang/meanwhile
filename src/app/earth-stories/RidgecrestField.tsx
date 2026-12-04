import { createContext, lazy, Suspense, useContext, type ReactNode } from "react";
import type { ReplayProps } from "../observations/RecordedReplay";
import { useFieldChapter } from "../observations/useFieldChapter";

const Study = lazy(() =>
  import("./RidgecrestStudy").then(({ RidgecrestStudy }) => ({ default: RidgecrestStudy })),
);
const Field = createContext<ReturnType<typeof useFieldChapter> | null>(null);
export const useRidgecrestField = () => useContext(Field);

export function RidgecrestField({ children, ...panel }: ReplayProps & { children: ReactNode }) {
  const field = useFieldChapter(panel, "ridgecrestStudy", "open-ridgecrest-study");
  return (
    <Field.Provider value={field}>
      {children}
      {field.open && (
        <Suspense fallback={null}>
          <Study {...panel} back={field.exit} />
        </Suspense>
      )}
    </Field.Provider>
  );
}
