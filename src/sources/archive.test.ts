import { describe, expect, it, vi } from "vitest";
import { ARCHIVE_LIMIT, countForDay, dayRange, fetchArchive } from "./archive";

const usgsBody = (n: number) => ({
  features: Array.from({ length: n }, (_, i) => ({
    id: `us${i}`,
    properties: {
      mag: 4.5,
      place: "10 km N of Somewhere",
      time: Date.parse("2026-07-04T05:00:00Z") + i,
      updated: 1,
      magType: "mww",
      type: "earthquake",
    },
    geometry: { coordinates: [140, 38, 30] },
  })),
});
const emscBody = (n: number) => ({
  features: Array.from({ length: n }, (_, i) => ({
    id: `em${i}`,
    properties: {
      mag: 4.4,
      magtype: "mw",
      flynn_region: "SOMEWHERE",
      time: "2026-07-04T05:00:01Z",
      lat: 38.05,
      lon: 140.05,
      depth: 28,
      unid: `e${i}`,
      lastupdate: "2026-07-04T05:01:00Z",
    },
  })),
});
const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe("asking both agencies for a day that has already happened", () => {
  it("asks each for the span, with the row limit and the magnitude floor", async () => {
    const seen: string[] = [];
    const get = vi.fn(async (url: string) => {
      seen.push(url);
      return ok(url.includes("usgs") ? usgsBody(2) : emscBody(2));
    });
    const span = dayRange("2026-07-04")!;
    await fetchArchive(span.from, span.to, 2.5, get);
    expect(seen).toHaveLength(2);
    for (const url of seen) {
      expect(url).toContain("2026-07-04T00:00:00");
      expect(url).toContain(`limit=${ARCHIVE_LIMIT}`);
      expect(url).toMatch(/minmag(nitude)?=2\.5/);
    }
    expect(new URL(seen[0]!).searchParams.get("endtime")).toBe("2026-07-04T23:59:59.999");
    expect(new URL(seen[1]!).searchParams.get("endtime")).toBe("2026-07-05T00:00:00.000");
  });

  it("merges both agencies through the live parsers", async () => {
    const get = async (url: string) => ok(url.includes("usgs") ? usgsBody(3) : emscBody(2));
    const span = dayRange("2026-07-04")!;
    const got = await fetchArchive(span.from, span.to, 2, get);
    expect(got.readings.filter((r) => r.source === "usgs")).toHaveLength(3);
    expect(got.readings.filter((r) => r.source === "emsc")).toHaveLength(2);
    expect(got.answered.usgs).toEqual({ count: 3, truncated: false });
    expect(got.answered.emsc).toEqual({ count: 2, truncated: false });
  });

  it("says when an answer came back at the row limit, rather than calling it a whole day", async () => {
    const mixed = { features: [...usgsBody(ARCHIVE_LIMIT - 1).features, null] };
    const get = async (url: string) => ok(url.includes("usgs") ? mixed : emscBody(1));
    const { from, to } = dayRange("2026-07-04")!;
    const got = await fetchArchive(from, to, 2, get);
    expect(got.answered.usgs).toEqual({ count: ARCHIVE_LIMIT - 1, truncated: true });
    expect(got.answered.emsc).toEqual({ count: 1, truncated: false });
  });

  it("distinguishes an agency that did not answer from one that answered nothing", async () => {
    /*
     * Null and zero are different facts, and only one of them is the agency's day being quiet. The
     * live path makes the same distinction for a dead feed.
     */
    const get = async (url: string) => {
      if (url.includes("usgs")) throw new Error("offline");
      return ok(emscBody(0));
    };
    const got = await fetchArchive(0, 86_400_000, 2, get);
    expect(got.answered.usgs).toBeNull();
    expect(got.answered.emsc).toEqual({ count: 0, truncated: false });
    expect(got.readings).toEqual([]);
  });

  it("survives a refusal from either side without losing the other", async () => {
    const get = async (url: string) =>
      url.includes("usgs") ? new Response("", { status: 503 }) : ok(emscBody(2));
    const { from, to } = dayRange("2026-07-04")!;
    const got = await fetchArchive(from, to, 2, get);
    expect(got.answered.usgs).toBeNull();
    expect(got.readings).toHaveLength(2);
  });

  it.each(["usgs", "emsc"] as const)(
    "keeps %s's HTTP 204 distinct from an unreadable catalogue",
    async (empty) => {
      const get = async (url: string) => {
        const source = url.includes("usgs") ? "usgs" : "emsc";
        return source === empty ? new Response(null, { status: 204 }) : ok({ features: [null, {}] });
      };
      const got = await fetchArchive(0, 86_400_000, 2, get);
      expect(got.answered[empty]).toEqual({ count: 0, truncated: false });
      expect(got.answered[empty === "usgs" ? "emsc" : "usgs"]).toBeNull();
      expect(got.readings).toEqual([]);
    },
  );
});

describe("the day a date names", () => {
  it("is midnight to midnight UTC, so a shared day means one day everywhere", () => {
    const span = dayRange("2026-07-04")!;
    expect(new Date(span.from).toISOString()).toBe("2026-07-04T00:00:00.000Z");
    expect(span.to - span.from).toBe(86_400_000);
  });

  it("refuses a date it cannot read rather than defaulting to now", () => {
    expect(dayRange("not-a-day")).toBeNull();
    expect(dayRange("")).toBeNull();
    expect(dayRange("2026-02-31")).toBeNull();
  });
});

describe("the day's end is exclusive, which has bitten once", () => {
  const before = dayRange("2026-07-04")!;
  const after = dayRange("2026-07-05")!;
  const midnight = after.from;
  const origins = [midnight - 1, midnight, midnight + 500];
  const inProviderRange = (request: string, time: number) => {
    const params = new URL(request).searchParams;
    const start = Date.parse(`${params.get("starttime")}Z`);
    const end = Date.parse(`${params.get("endtime")}Z`);
    return time >= start && time <= end;
  };

  it("assigns each agency's reports and counts to exactly one UTC day", async () => {
    const usgs = usgsBody(origins.length).features.map((row, i) => ({
      ...row,
      properties: { ...row.properties, time: origins[i]! },
    }));
    const emscOrigins = [midnight - 0.25, midnight, midnight + 500];
    const emsc = emscBody(origins.length).features.map((row, i) => ({
      ...row,
      properties: {
        ...row.properties,
        time: i === 0 ? "2026-07-04T23:59:59.999750Z" : new Date(origins[i]!).toISOString(),
      },
    }));
    const get = async (url: string) =>
      ok({
        features: url.includes("usgs")
          ? usgs.filter((row) => inProviderRange(url, row.properties.time))
          : emsc.filter((_, i) => inProviderRange(url, emscOrigins[i]!)),
      });
    const previous = await fetchArchive(before.from, before.to, 2, get);
    const next = await fetchArchive(after.from, after.to, 2, get);

    expect(previous.readings.map((row) => [row.source, row.time])).toEqual([
      ["usgs", midnight - 1],
      ["emsc", midnight - 1],
    ]);
    expect(next.readings.map((row) => [row.source, row.time])).toEqual([
      ["usgs", midnight],
      ["usgs", midnight + 500],
      ["emsc", midnight],
      ["emsc", midnight + 500],
    ]);
    for (const source of ["usgs", "emsc"] as const) {
      expect(previous.answered[source]).toEqual({ count: 1, truncated: false });
      expect(next.answered[source]).toEqual({ count: 2, truncated: false });
    }
  });

  it("uses both UTC edges when counting each date separately", async () => {
    const get = vi.fn<typeof fetch>(async (request) => {
      const url = request instanceof Request ? request.url : String(request);
      return ok({ count: origins.filter((time) => inProviderRange(url, time)).length });
    });
    expect(await countForDay("2026-07-04", 2.5, get)).toBe(1);
    expect(await countForDay("2026-07-05", 2.5, get)).toBe(2);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("counts a readable reply outside the day as an answered zero", async () => {
    const [row] = usgsBody(1).features;
    const body = ok({ features: [{ ...row!, properties: { ...row!.properties, time: midnight } }] });
    const get = async (url: string) => (url.includes("usgs") ? body : ok(emscBody(0)));
    const got = await fetchArchive(before.from, before.to, 2, get);
    expect(got.readings).toEqual([]);
    expect(got.answered.usgs).toEqual({ count: 0, truncated: false });
  });

  it("ends at the next midnight rather than at 23:59", () => {
    const span = dayRange("2026-05-15")!;
    expect(new Date(span.from).toISOString()).toBe("2026-05-15T00:00:00.000Z");
    expect(new Date(span.to).toISOString()).toBe("2026-05-16T00:00:00.000Z");
  });

  it("so anything labelling a day must use `from`", () => {
    /*
     * The still captioned itself from `to` and named 2026-05-16 over a picture of the 15th, while the
     * rail beside it said the 15th. Pinned here because the fault is in the shape of the span, not in
     * the caption: any future reader deriving a date from `to` gets the next day.
     */
    const span = dayRange("2026-05-15")!;
    expect(new Date(span.to).toISOString().slice(0, 10)).toBe("2026-05-16");
    expect(new Date(span.from).toISOString().slice(0, 10)).toBe("2026-05-15");
  });
});

describe("counting one day, when the agency will not answer", () => {
  /*
   * A 500 carries a body. Without the status check the count is read straight out of it, and an
   * error page that happens to hold a number becomes the number of earthquakes on that day.
   */
  it("takes no count from a response that failed", async () => {
    const get = vi.fn(async () => new Response(JSON.stringify({ count: 9999 }), { status: 500 }));
    expect(await countForDay("2026-07-04", 2.5, get)).toBeNull();
  });

  it("takes the count from one that worked", async () => {
    const get = vi.fn(async () => new Response(JSON.stringify({ count: 12 }), { status: 200 }));
    expect(await countForDay("2026-07-04", 2.5, get)).toBe(12);
  });

  it("counts a bodyless successful answer as zero", async () => {
    const get = vi.fn(async () => new Response(null, { status: 204 }));
    expect(await countForDay("2026-07-04", 2.5, get)).toBe(0);
  });

  it("says nothing rather than guessing when the count is not a number", async () => {
    const get = vi.fn(async () => new Response(JSON.stringify({ count: "lots" }), { status: 200 }));
    expect(await countForDay("2026-07-04", 2.5, get)).toBeNull();
  });
});
