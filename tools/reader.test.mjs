import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const origin = "https://meanwhile.aidenjang.com";
const reader = origin + "/offline/";
const source = readFileSync("public/offline/reader.js", "utf8");
const html = readFileSync("public/offline/index.html", "utf8");
const response = (body = html, status = 200, type = "text/html; charset=utf-8") =>
  new globalThis.Response(body, { status, headers: { "content-type": type } });
function harness() {
  const listeners = new Map();
  const state = { network: () => response(), cache: undefined, blocked: false, writes: 0 };
  const open = async (name) => {
    assert.equal(name, "meanwhile-reader-v1");
    if (state.blocked) throw Error("Storage blocked");
    return {
      async add(url) {
        const body = await state.network();
        if (!body.ok) throw Error();
        await this.put(url, body);
      },
      async match(url) {
        assert.equal(url, reader);
        return state.cache?.clone();
      },
      async put(url, body) {
        assert.equal(url, reader);
        state.writes++;
        state.cache = body.clone();
      },
    };
  };
  runInNewContext(source, {
    self: {
      location: new URL("/reader.js", origin),
      addEventListener: (name, handler) => listeners.set(name, handler),
    },
    URL,
    fetch: async () => state.network(),
    caches: {
      open,
      async match(url, opts) {
        return (await open(opts.cacheName)).match(url);
      },
    },
  });
  return {
    state,
    install() {
      let work;
      listeners.get("install")({
        waitUntil(task) {
          work = task;
        },
      });
      assert.ok(work);
      return work;
    },
    navigate(path, extra = {}) {
      let work;
      listeners.get("fetch")({
        request: { url: new URL(path, origin).href, mode: "navigate", method: "GET", ...extra },
        respondWith(task) {
          work = task;
        },
      });
      return work;
    },
  };
}
test("the reader only intercepts explicit local document navigations", () => {
  const { navigate } = harness();
  for (const path of [
    "/?q=1",
    "/offline/?x=1",
    "/api/location",
    "/city/tokyo/",
    "/offline/reader.js",
    "https://elsewhere.example/",
  ])
    assert.equal(navigate(path), undefined);
  for (const props of [{ mode: "cors" }, { method: "POST" }])
    assert.equal(navigate("/offline/", props), undefined);
});
test("a failed install cannot replace a saved reader with the app shell", async () => {
  const { install, state } = harness();
  await install();
  for (const invalid of [
    () => response("<html>Globe</html>"),
    () => response(html, 503),
    () => response(html, 200, "text/plain"),
  ]) {
    state.network = invalid;
    await assert.rejects(install());
  }
  assert.equal(state.writes, 1);
  assert.equal(await state.cache.text(), html);
});
test("both entry points survive outages without caching the globe", async () => {
  const { install, state, navigate } = harness();
  await install();
  for (const path of ["/", "/offline/"]) {
    state.network = () => {
      throw Error("offline");
    };
    assert.equal(await (await navigate(path)).text(), html);
    state.network = () => response("temporarily unavailable", 503);
    assert.equal(await (await navigate(path)).text(), html);
  }
  state.network = () => response("<html>Globe</html>");
  assert.equal(await (await navigate("/")).text(), "<html>Globe</html>");
  assert.equal(await (await navigate("/offline/")).text(), html);
  assert.equal(state.writes, 1);
});
test("online navigations survive unavailable cache storage and preserve HTTP errors without a fallback", async () => {
  const { state, navigate } = harness();
  state.blocked = true;
  for (const path of ["/", "/offline/"]) {
    state.network = () => response();
    assert.equal(await (await navigate(path)).text(), html);
    state.network = () => response("busy", 503);
    assert.equal((await navigate(path)).status, 503);
    state.network = () => {
      throw Error("network error");
    };
    await assert.rejects(navigate(path), /network error/);
  }
});
test("the latest valid reader is used on the next offline visit", async () => {
  const { state, navigate, install } = harness();
  await install();
  const revised = html.replace("Original readings", "Recent readings");
  assert.notEqual(html, revised);
  state.network = () => response(revised);
  assert.equal(await (await navigate("/offline/")).text(), revised);
  state.network = () => {
    throw Error("network error");
  };
  assert.equal(await (await navigate("/")).text(), revised);
});
