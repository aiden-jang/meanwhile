import { expect, it, vi } from "vitest";
import shell from "../index.html?raw";
import { livePreview } from "./livePreview";

const path = "/share/live/quake/1797757005246/2/";
const url = "https://example.org" + path;
const assets = { fetch: vi.fn(async () => new Response(shell)) };

it("renders a social preview from the stop and UTC time, without reflecting query or host", async () => {
  const page = await livePreview(new Request(url + "?name=untrusted"), assets);
  const html = await page?.text();
  expect(html).toContain('<meta property="og:title" content="Tokyo · 08:56 UTC · meanwhile."');
  expect(html).toContain("<title>Tokyo · 08:56 UTC · meanwhile.</title>");
  expect(html).toContain('property="og:url" content="https://meanwhile.aidenjang.com' + path);
  expect(html).toContain('rel="canonical" href="https://meanwhile.aidenjang.com' + path);
  expect(html?.match(/Replay 2026-12-20/g)).toHaveLength(2);
  expect(html).not.toMatch(/example.org|untrusted/);
  expect(html).toContain('property="og:image"');
});
it("only serves preview pages for valid GET and HEAD requests", async () => {
  expect((await livePreview(new Request(url, { method: "HEAD" }), assets))?.body).toBeNull();
  expect(await livePreview(new Request(url, { method: "POST" }), assets)).toBeNull();
  expect(await livePreview(new Request(url.replace("quake", "unknown")), assets)).toBeNull();
});

it("shows the dated Earth today card without publishing the recap data", async () => {
  const day = "/share/day/2026-12-20/";
  const request = new Request("https://example.org" + day + "?fake=1#v1=private");
  const html = await (await livePreview(request, assets))?.text();
  expect(html).toContain("<title>Earth today · 20 December 2026</title>");
  expect(html).toContain('property="og:title" content="Earth today · 20 December 2026"');
  expect(html?.match(/Replay 20 December 2026/g)).toHaveLength(2);
  expect(html).toContain(
    'property="og:image" content="https://meanwhile.aidenjang.com/share/earth-today.png"',
  );
  expect(html?.match(/Three stories in 30 seconds/g)).toHaveLength(2);
  expect(html).toContain('rel="canonical" href="https://meanwhile.aidenjang.com' + day);
  expect(html).not.toMatch(/example.org|fake=1|private|share\.png/);
  expect((await livePreview(new Request(request, { method: "HEAD" }), assets))?.body).toBeNull();
  for (const date of ["2026-02-29", "2026-13-01", "2026-00-01", "invalid"]) {
    expect(await livePreview(new Request("https://example.org/share/day/" + date + "/"), assets)).toBeNull();
  }
});

it("shows only the validated pair and public local times", async () => {
  const at = Date.UTC(2026, 11, 21, 18);
  const pair = "https://example.org/share/pair/new-york/seoul/" + at + "/";
  const response = await livePreview(new Request(pair + "?favorite=private"), assets);
  const html = await response?.text();
  expect(html).toContain("New York and Seoul");
  expect(html).toContain("1:00 PM in New York");
  expect(html).toContain("3:00 AM in Seoul");
  expect(html).not.toMatch(/private|example.org/);
  expect(await livePreview(new Request(pair.replace("seoul", "unknown")), assets)).toBeNull();
});

it("serves distinct 1200 by 630 PNG cards from public paths only", async () => {
  const urls = [
    "pair/new-york/seoul/1797876000000",
    "pair/tokyo/sao-paulo/1797876000000",
    "week/2026-12-22/0",
    "week/2026-12-22/1",
  ];
  const sizes = [];
  for (const key of urls) {
    const base = "https://example.org/share/" + key + "/";
    const html = await (await livePreview(new Request(base + "?private=abc#test"), assets))!.text();
    expect(html).toContain(
      'property="og:image" content="https://meanwhile.aidenjang.com/share/' + key + '/card.png"',
    );
    expect(html).not.toMatch(/private|example.org|#test/);
    const r = await livePreview(new Request(base + "card.png"), assets);
    expect(r?.headers.get("Content-Type")).toBe("image/png");
    const bytes = await r!.arrayBuffer();
    expect([...new Uint8Array(bytes, 0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const data = new DataView(bytes);
    expect([data.getUint32(16), data.getUint32(20)]).toEqual([1200, 630]);
    sizes.push(new Uint8Array(bytes));
  }
  expect(sizes[0]).not.toEqual(sizes[1]);
  expect(sizes[2]).not.toEqual(sizes[3]);
});
it("rejects unknown card paths and query overrides", async () => {
  for (const path of [
    "pair/a/b/1797876000000/card.png",
    "week/2026-02-30/0/card.png",
    "week/2026-12-22/2/card.png?city=private",
  ]) {
    expect((await livePreview(new Request("https://example.org/share/" + path), assets))?.status).toBe(404);
  }
});
