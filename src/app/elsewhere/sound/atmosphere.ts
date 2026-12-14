const tones = {
  Wind: { bands: [470, 790, 210], q: 0.86, gain: 0.44, speed: 0.12, swell: 0.8, drift: 0.36 },
  Rain: { bands: [1300, 5300, 2900], q: 0.48, gain: 0.12, speed: 0.68, swell: 0.22, drift: 0.05 },
  Ocean: { bands: [455, 820, 180], q: 0.74, gain: 0.43, speed: 0.089, swell: 0.8, drift: 0.86 },
};
export type Ambience = keyof typeof tones;

function voice(ctx: AudioContext, output: GainNode, index: number) {
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = index === 0 ? "lowpass" : "bandpass";
  const level = ctx.createGain();
  const stereo = ctx.createStereoPanner();
  stereo.pan.value = (index - 1) * 0.56;
  noise.connect(filter).connect(level).connect(stereo).connect(output);
  const pulse = ctx.createOscillator();
  const swell = ctx.createGain();
  pulse.connect(swell).connect(level.gain);
  const drift = index === 1 ? ctx.createGain() : null;
  if (drift) pulse.connect(drift).connect(stereo.pan);
  return {
    tune(name: Ambience, initial: boolean) {
      const tone = tones[name];
      const set = (parameter: AudioParam, value: number) => {
        if (initial) parameter.value = value;
        else parameter.setTargetAtTime(value, ctx.currentTime, 0.09);
      };
      set(filter.frequency, tone.bands[index]);
      set(filter.Q, tone.q);
      set(level.gain, tone.gain);
      set(pulse.frequency, tone.speed * (1 + index * 0.22));
      set(swell.gain, tone.gain * tone.swell);
      if (drift) set(drift.gain, tone.drift);
      if (initial) {
        pulse.start();
        noise.start();
      }
    },
    stop() {
      pulse.stop();
      noise.stop();
      pulse.disconnect();
      noise.disconnect();
    },
  };
}

function level(volume: number) {
  return Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) / 100 : 0;
}

export function startAtmosphere(name: Ambience, volume: number) {
  const ctx = new AudioContext();
  let closed = false;
  let output: GainNode | undefined;
  const voices: ReturnType<typeof voice>[] = [];
  function close() {
    if (closed) return;
    closed = true;
    output?.disconnect();
    for (const part of voices) part.stop();
    void ctx.close().catch(() => {});
  }
  async function begin() {
    await ctx.resume();
    // A permission prompt can outlast the scene or a tap on Pause.
    if (closed) return;
    if (ctx.state !== "running") throw new Error("Audio unavailable");
    output = ctx.createGain();
    output.gain.value = level(volume);
    output.connect(ctx.destination);
    const fade = ctx.createGain();
    fade.gain.value = 0;
    fade.connect(output);
    for (let index = 0; index < 3; index++) {
      const part = voice(ctx, fade, index);
      part.tune(name, true);
      voices.push(part);
    }
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.45);
  }
  return {
    ready: begin().catch((error) => {
      close();
      throw error;
    }),
    select(next: Ambience) {
      if (closed || next === name) return;
      name = next;
      for (const part of voices) part.tune(name, false);
    },
    setVolume(next: number) {
      if (closed) return;
      volume = next;
      output?.gain.setTargetAtTime(level(volume), ctx.currentTime, 0.05);
    },
    close,
  };
}
