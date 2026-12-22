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
