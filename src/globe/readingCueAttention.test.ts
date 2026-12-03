import { expect, test, vi } from "vitest";
import { createReadingCueAttention } from "./readingCueAttention";

test("a label crossing the pointer does not hold rotation after steering", () => {
  const events = new EventTarget();
  class Label {
    isConnected = true;
    closest() {
      return this;
    }
  }
  const label = new Label();
  vi.stubGlobal("window", events);
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("Element", Label);
  const attention = createReadingCueAttention();
  const detach = attention.attach(vi.fn());
  try {
    const send = (name: string, buttons = 0, pointerType = "mouse") => {
      const event = Object.assign(new Event(name), { buttons, pointerType });
      Object.defineProperty(event, "target", { value: label });
      events.dispatchEvent(event);
    };
    send("pointerover");
    expect(attention.paused()).toBe(false);
    send("pointermove", 1);
    expect(attention.paused()).toBe(false);
    send("pointermove", 0, "touch");
    expect(attention.paused()).toBe(false);
    send("pointermove");
    expect(attention.paused()).toBe(true);
  } finally {
    detach();
    vi.unstubAllGlobals();
  }
});
