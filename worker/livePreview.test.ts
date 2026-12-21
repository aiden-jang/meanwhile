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
