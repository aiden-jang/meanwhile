import { useSyncExternalStore } from "react";
import { replaceViewLocation, subscribeViewLocation } from "../viewLocation";
import { type FilmId, isFilm } from "./filmIds";
const change = "meanwhile:cinema";
function onChange(update: () => void) {
  const release = subscribeViewLocation(update);
  window.addEventListener(change, update);
  return () => {
    release();
    window.removeEventListener(change, update);
  };
}
function read() {
  const id = new URLSearchParams(location.search).get("film");
  return isFilm(id) ? id : null;
}
export function useFilm() {
  return useSyncExternalStore(onChange, read);
}
export function filmUrl(id: FilmId | null, href: string) {
  const url = new URL(href);
  if (id) url.searchParams.set("film", id);
  else url.searchParams.delete("film");
  return url.pathname + url.search + url.hash;
}
export function pushFilm(id: FilmId, origin: string) {
  history.pushState({ ...history.state, filmOrigin: origin }, "", filmUrl(id, location.href));
  window.dispatchEvent(new Event(change));
}
export function selectFilm(id: FilmId | null) {
  replaceViewLocation(filmUrl(id, location.href));
}
