import { useEffect, useState } from "react";
import { loadBlackMarble } from "../../sources/observations/blackMarble";

export function useBlackMarbleArchive() {
  const [archive, setArchive] = useState<Awaited<ReturnType<typeof loadBlackMarble>>>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void loadBlackMarble().then(
      (value) => active && setArchive(value),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [attempt]);
  return {
    archive,
    failed,
    retry() {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}
