import { lazy, Suspense } from "react";
import type { ElsewhereId } from "../film/filmIds";

const City = lazy(() => import("./city/City").then(({ City }) => ({ default: City })));
const Voyage = lazy(() => import("./voyage/Voyage").then(({ Voyage }) => ({ default: Voyage })));
const Places = lazy(() => import("./places/Places").then(({ Places }) => ({ default: Places })));
const Sound = lazy(() => import("./sound/Sound").then(({ Sound }) => ({ default: Sound })));
const Planet = lazy(() => import("./planet/Planet").then(({ Planet }) => ({ default: Planet })));

type Props = {
  id: ElsewhereId;
  phone: boolean;
  paused: boolean;
  quiet: boolean;
  setQuiet: (quiet: boolean) => void;
};

function Scene({ id, quiet, setQuiet, ...props }: Props) {
  switch (id) {
    case "two":
    case "post":
      return <City {...props} postcard={id === "post"} />;
    case "daylight":
    case "flight":
      return <Voyage {...props} flight={id === "flight"} />;
    case "mine":
    case "recap":
      return <Places {...props} recap={id === "recap"} />;
    case "listen":
      return <Sound {...props} />;
    case "orbiting":
      return <Planet {...props} quiet={quiet} setQuiet={setQuiet} />;
  }
}

export function Elsewhere(props: Props) {
  return (
    <Suspense
      fallback={
        <div role="status" className="film-loading">
          Opening scene…
        </div>
      }
    >
      <Scene {...props} />
    </Suspense>
  );
}
