import { afterEach, describe, expect, it, vi } from "vitest";
import { startAtmosphere } from "./atmosphere";

afterEach(() => vi.unstubAllGlobals());

function mockAudio() {
  const parameter = () => ({
    value: 0,
    setTargetAtTime: vi.fn(),
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const node = () => ({
    connect: <T>(target: T) => target,
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });
  const ctx = {
    currentTime: 3,
    sampleRate: 8000,
    state: "running",
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createBuffer: vi.fn((_channels: number, frames: number) => ({
      getChannelData: () => new Float32Array(frames),
    })),
    createBufferSource: vi.fn(() => ({ ...node(), loop: false })),
    createBiquadFilter: vi.fn(() => ({ ...node(), frequency: parameter(), Q: parameter() })),
    createOscillator: vi.fn(() => ({ ...node(), frequency: parameter() })),
    createStereoPanner: vi.fn(() => ({ ...node(), pan: parameter() })),
    createGain: vi.fn(() => ({ ...node(), gain: parameter() })),
  };
  vi.stubGlobal("AudioContext", function () {
    return ctx;
  });
  return ctx;
}

describe("stereo soundscapes", () => {
  it("fades in only after resuming and retunes the same three stereo layers", async () => {
    const ctx = mockAudio();
    const session = startAtmosphere("Wind", 32);
    expect(ctx.resume).toHaveBeenCalledOnce();
    expect(ctx.createBufferSource).not.toHaveBeenCalled();
    await session.ready;
    const [output, fade] = ctx.createGain.mock.results.map((entry) => entry.value);
    expect(output.gain.value).toBe(0.32);
    expect(fade.gain.setValueAtTime).toHaveBeenCalledWith(0, 3);
    expect(fade.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1, 3.45);
    expect(ctx.createStereoPanner.mock.results.map((entry) => entry.value.pan.value)).toEqual([
      -0.56, 0, 0.56,
    ]);
    const center = ctx.createBiquadFilter.mock.results[1].value.frequency;
    expect(center.value).toBe(790);
    session.select("Rain");
    expect(center.setTargetAtTime).toHaveBeenLastCalledWith(5300, 3, 0.09);
    session.select("Ocean");
    expect(center.setTargetAtTime).toHaveBeenLastCalledWith(820, 3, 0.09);
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(3);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(3);
    session.setVolume(51);
    expect(output.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.51, 3, 0.05);
    session.setVolume(0);
    expect(output.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 3, 0.05);
    session.close();
    session.close();
    expect(ctx.close).toHaveBeenCalledOnce();
    expect(output.disconnect).toHaveBeenCalledOnce();
    for (const entry of [...ctx.createBufferSource.mock.results, ...ctx.createOscillator.mock.results]) {
      expect(entry.value.start).toHaveBeenCalledOnce();
      expect(entry.value.stop).toHaveBeenCalledOnce();
      expect(entry.value.disconnect).toHaveBeenCalledOnce();
    }
  });

  it("honors changes made during startup without overshooting the volume range", async () => {
    const ctx = mockAudio();
    const session = startAtmosphere("Wind", 20);
    session.select("Ocean");
    session.setVolume(120);
    await session.ready;
    expect(ctx.createBiquadFilter.mock.results[0].value.frequency.value).toBe(455);
    const output = ctx.createGain.mock.results[0].value;
    expect(output.gain.value).toBe(1);
    session.setVolume(NaN);
    expect(output.gain.setTargetAtTime).toHaveBeenCalledWith(0, 3, 0.05);
    session.close();
  });

  it("cannot start after leaving the scene while audio is resuming", async () => {
    const ctx = mockAudio();
    const session = startAtmosphere("Rain", 32);
    session.close();
    await session.ready;
    expect(ctx.createGain).not.toHaveBeenCalled();
    expect(ctx.close).toHaveBeenCalledOnce();
  });

  it("releases the context when permission or stereo synthesis fails", async () => {
    const ctx = mockAudio();
    ctx.resume.mockRejectedValueOnce(new Error("Permission denied"));
    await expect(startAtmosphere("Rain", 32).ready).rejects.toThrow("Permission denied");
    ctx.createStereoPanner.mockImplementationOnce(() => {
      throw new Error("Unsupported");
    });
    await expect(startAtmosphere("Wind", 20).ready).rejects.toThrow("Unsupported");
    expect(ctx.close).toHaveBeenCalledTimes(2);
  });
});
