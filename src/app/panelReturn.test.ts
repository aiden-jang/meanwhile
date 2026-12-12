import { afterEach, describe, expect, it, vi } from "vitest";
import { restorePanel } from "./panelReturn";

afterEach(() => vi.unstubAllGlobals());
describe("return to a reading panel", () => {
  it("restores scroll without moving the world and skips a hidden trigger", () => {
    const panel = { getClientRects: () => [1], scrollTo: vi.fn(), focus: vi.fn(), hasAttribute: () => false };
    const trigger = { ...panel, getClientRects: () => [], closest: () => null, focus: vi.fn() };
    const fallback = { ...panel, focus: vi.fn() };
    const nodes: Record<string, typeof panel> = { panel, trigger, fallback };
    vi.stubGlobal("document", { getElementById: (id: string) => nodes[id], querySelector: () => null });
    restorePanel({ scrollTarget: "panel", scroll: 318, focus: "trigger", fallback: "fallback" });
    expect(panel.scrollTo).toHaveBeenCalledWith(0, 318);
    expect(trigger.focus).not.toHaveBeenCalled();
    expect(fallback.focus).toHaveBeenCalledWith({ preventScroll: true });
  });
  it("reopens the returning tour trigger's disclosure before checking its visibility", () => {
    const disclosure = { open: false, getClientRects: () => [1] };
    const trigger = {
      getClientRects: () => (disclosure.open ? [1] : []),
      closest: () => disclosure,
      hasAttribute: () => false,
      focus: vi.fn(),
    };
    const panel = {
      getClientRects: () => [1],
      contains: (node: unknown) => node === disclosure,
      scrollTo: vi.fn(),
    };
    vi.stubGlobal("document", {
      getElementById: (id: string) => (id === "panel" ? panel : trigger),
      querySelector: () => null,
    });
    restorePanel({ scrollTarget: "panel", scroll: 318, focus: "start-story-tour" });
    expect(disclosure.open).toBe(true);
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(panel.scrollTo).toHaveBeenCalledWith(0, 318);
  });
  it("restores a story link inside its information dialog and lets it scroll into view", () => {
    const dialog = { showModal: vi.fn() };
    const trigger = {
      getClientRects: () => (dialog.showModal.mock.calls.length ? [1] : []),
      closest: () => dialog,
      hasAttribute: () => false,
      focus: vi.fn(),
    };
    const panel = {
      getClientRects: () => [1],
      contains: (node: unknown) => node === dialog,
      scrollTo: vi.fn(),
    };
    vi.stubGlobal("document", {
      getElementById: (id: string) => (id === "panel" ? panel : trigger),
      querySelector: () => null,
    });
    restorePanel({ scrollTarget: "panel", scroll: 0, focus: "after-dark-story-picker" });
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: false });
  });
  it("restores the background rail scroll while Saved owns keyboard focus", () => {
    const panel = { getClientRects: () => [1], scrollTo: vi.fn(), focus: vi.fn() };
    const saved = { contains: () => false };
    vi.stubGlobal("document", { getElementById: () => panel, querySelector: () => saved });
    restorePanel({ scrollTarget: "chrome-rail", scroll: 212, focus: "saved-observations" });
    expect(panel.scrollTo).toHaveBeenCalledWith(0, 212);
    expect(panel.focus).not.toHaveBeenCalled();
  });
  it("does not steal focus after the destination disappears", () => {
    const focus = vi.fn();
    vi.stubGlobal("document", { getElementById: () => ({ getClientRects: () => [], focus }) });
    restorePanel({ scrollTarget: "old-panel", scroll: 10, focus: "old-trigger" });
    expect(focus).not.toHaveBeenCalled();
  });
});
