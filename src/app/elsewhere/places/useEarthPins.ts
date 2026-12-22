import { stored } from "../../stored";
import { useStoredNumber } from "../../useStored";
import { places, validPins } from "./localTime";
import { skyCities } from "../../tonight/cities";

// Append only. The original three bits also drive the illustrated city scenes.
const other = [
  "Amsterdam",
  "Anchorage",
  "Auckland",
  "Buenos Aires",
  "Cape Town",
  "Chicago",
  "Delhi",
  "Honolulu",
  "London",
  "Los Angeles",
  "Mexico City",
  "Nairobi",
  "Paris",
  "Reykjavík",
  "San Francisco",
  "Seoul",
  "Singapore",
  "Sydney",
  "Toronto",
  "São Paulo",
];
let session: number | undefined, extraSession: number | undefined;
export function useEarthPins() {
  const [pins, save] = useStoredNumber("earthPlaces", 0, (n) => session ?? validPins(n));
  const [extra, saveExtra] = useStoredNumber(
    "liveCities",
    0,
    (n) => extraSession ?? (Number.isInteger(n) && n >= 0 && n < 2 ** other.length ? n : 0),
  );
  const selected = (name: string) => {
    const place = places.find((p) => p.name === name);
    return Boolean(place ? pins & place.bit : extra & (1 << other.indexOf(name)));
  };
  function toggle(name: string) {
    const place = places.find((p) => p.name === name);
    if (place) {
      const next = pins ^ place.bit;
      save(next);
      session = stored("earthPlaces") === String(next) ? undefined : next;
    } else if (other.includes(name)) {
      const next = extra ^ (1 << other.indexOf(name));
      saveExtra(next);
      extraSession = stored("liveCities") === String(next) ? undefined : next;
    }
  }
  return {
    pins,
    toggle,
    selected,
    favorites: skyCities.filter((c) => selected(c.name)),
    temporary: session !== undefined || extraSession !== undefined,
  };
}
