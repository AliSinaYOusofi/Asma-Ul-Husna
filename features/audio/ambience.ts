export type Sound = "wind" | "rain" | "water";

// Synthesize two independent channels locally. Wrap droplets across the seam so
// the last splash is still decaying when the first samples play again.
export function fillAmbience(samples: Float32Array, rate: number, sound: Sound, random = Math.random) {
  let low = 0;
  let mid = 0;
  let high = 0;
  // Prime the one-pole filters with the final noise samples for a continuous loop.
  for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
  for (let i = -1024; i < samples.length; i++) {
    const noise = samples[i < 0 ? samples.length + i : i];
    low += 0.032 * (noise - low);
    mid += 0.19 * (noise - mid);
    high += 0.65 * (noise - high);
    if (i < 0) continue;
    samples[i] = sound === "wind" ? low * 1.45 + mid * 0.1
      : sound === "rain" ? high * 0.13 + mid * 0.22 + low * 0.3
      : (mid - low) * 0.47 + low * 0.46;
  }

  if (sound === "wind") return;
  const rain = sound === "rain";
  const count = Math.floor(samples.length / rate * (rain ? 310 : 80));
  for (let n = 0; n < count; n++) {
    const start = Math.floor(random() * samples.length);
    const length = Math.round(rate * (rain ? 0.009 + 0.02 * random() : 0.025 + 0.065 * random()));
    const frequency = rain ? 1700 + random() * 3600 : 350 + random() ** 2 * 1550;
    const level = random() ** 3 * (rain ? 0.32 : 0.26);
    let phase = 0;
    for (let j = 0; j < length; j++) {
      const t = j / length;
      const envelope = Math.min(t * 30, 1) * (1 - t) ** 4;
      phase += 2 * Math.PI * frequency * (1 + t * (rain ? -0.12 : 0.62)) / rate;
      const drop = rain ? 0.6 * (random() * 2 - 1) + 0.4 * Math.sin(phase) : Math.sin(phase);
      samples[(start + j) % samples.length] += drop * envelope * level;
    }
  }
}

export function createAmbience() {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  // Reuse each loop while the player is on so switching back doesn't block the animation.
  const loops = new Map<Sound, AudioBuffer>();
  let track: { source: AudioBufferSourceNode; gain: GainNode; swell: OscillatorNode } | undefined;

  function fadeOut() {
    if (!track) return;
    const now = context.currentTime;
    track.gain.gain.setTargetAtTime(0, now, 0.075);
    track.source.stop(now + 0.5);
    track.swell.stop(now + 0.5);
    track = undefined;
  }

  function play(sound: Sound) {
    const rate = 24000;
    let buffer = loops.get(sound);
    if (!buffer) {
      buffer = context.createBuffer(2, rate * 11, rate);
      for (let channel = 0; channel < 2; channel++) {
        fillAmbience(buffer.getChannelData(channel), rate, sound);
      }
      loops.set(sound, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = sound === "wind" ? 520 : sound === "rain" ? 6800 : 2800;
    const swell = context.createOscillator();
    swell.frequency.value = sound === "wind" ? 0.079 : 0.133;
    const depth = context.createGain();
    depth.gain.value = sound === "wind" ? 300 : 550;
    swell.connect(depth).connect(filter.frequency);
    source.connect(filter).connect(gain).connect(output);
    source.onended = () => {
      source.disconnect();
      swell.disconnect();
      depth.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    fadeOut();
    track = { source, gain, swell };
    swell.start();
    source.start();
    gain.gain.setTargetAtTime(0.78, context.currentTime, 0.18);
  }

  return {
    play,
    volume(level: number) { output.gain.setTargetAtTime(level, context.currentTime, 0.065); },
    resume: () => context.resume(),
    suspend: () => context.suspend(),
    close() {
      fadeOut();
      // A suspended clock won't reach the scheduled end.
      if (context.state === "running") window.setTimeout(() => void context.close(), 520);
      else void context.close();
    },
  };
}
