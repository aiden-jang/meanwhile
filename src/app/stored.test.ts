import { afterEach, expect, it, vi } from "vitest";
import { stored, store } from "./stored";
import { readDepartures } from "./visitor/departingVisits";
import { emptyLibrary } from "./visitor/library";

function storage(entries: Record<string, string>) {
  const data = new Map(Object.entries(entries));
  vi.stubGlobal("localStorage", {
    get length() {
      return data.size;
    },
    key: (index: number) => [...data.keys()][index],
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  return data;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("copies previous preferences once and never replaces a current choice", () => {
  const data = storage({ "firstmotion.flat": "0", "eif.flat": "1", "firstmotion.ramp": "thermal" });
  expect(stored("flat")).toBe("1");
  expect(data.get("meanwhile.user.flat")).toBe("1");
  expect(stored("ramp")).toBe("thermal");
  expect(data.get("meanwhile.user.ramp")).toBe("thermal");
  expect(store("flat", "0")).toBe(true);
  expect(stored("flat")).toBe("0");
  expect(data.get("eif.flat")).toBe("1");
  expect(stored("unknown")).toBeNull();
  expect(data.has("meanwhile.user.unknown")).toBe(false);
});

it("keeps a saved library readable when the migration write is refused", () => {
  const saved = JSON.stringify(emptyLibrary());
  storage({ "eif.visits-v2": saved });
  vi.spyOn(localStorage, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  expect(stored("visits-v2")).toBe(saved);
  expect(localStorage.getItem("meanwhile.user.visits-v2")).toBeNull();
});

it("merges pending departures from both names in timestamp order", () => {
  const visit = { id: "katrina", seen: 1700000000000, position: {} };
  storage({
    "meanwhile.user.departing.200.a": JSON.stringify({ ...visit, completed: true }),
    "eif.departing.100.b": JSON.stringify(visit),
    "other.departing.300.c": JSON.stringify(visit),
  });
  const { library, keys } = readDepartures(emptyLibrary());
  expect(keys.sort()).toEqual(["eif.departing.100.b", "meanwhile.user.departing.200.a"]);
  expect(library.recent).toMatchObject([{ id: "katrina", completed: true }]);
});
