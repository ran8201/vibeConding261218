import type { Sound } from "./engine.ts";

type Tone = { type: OscillatorType; from: number; to: number; length: number; volume: number; delay?: number };

const TONES: Partial<Record<Sound, Tone[]>> = {
  shot: [{ type: "square", from: 1250, to: 480, length: 0.06, volume: 0.05 }],
  bomb: [{ type: "sine", from: 900, to: 190, length: 0.45, volume: 0.12 }],
  clang: [{ type: "triangle", from: 2100, to: 1700, length: 0.09, volume: 0.12 }],
  nest: [660, 880, 1100, 1320].map((f, i) => ({ type: "square", from: f, to: f, length: 0.09, volume: 0.07, delay: i * 0.08 })),
  extend: [523, 659, 784, 1047].map((f, i) => ({ type: "square", from: f, to: f, length: 0.14, volume: 0.07, delay: i * 0.12 })),
  boss: [0, 0.3, 0.6].map((delay) => ({ type: "sawtooth", from: 130, to: 98, length: 0.24, volume: 0.12, delay })),
  clear: [392, 523, 659, 784, 1047].map((f, i) => ({ type: "triangle", from: f, to: f, length: 0.2, volume: 0.16, delay: 0.3 + i * 0.13 })),
};

const BLASTS: Partial<Record<Sound, { length: number; cutoff: number; volume: number }>> = {
  hit: { length: 0.16, cutoff: 2600, volume: 0.16 },
  blast: { length: 0.3, cutoff: 900, volume: 0.35 },
  crash: { length: 0.9, cutoff: 1300, volume: 0.4 },
  clear: { length: 1.1, cutoff: 700, volume: 0.45 },
};

export function createAudio() {
  let context: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let muted = false;

  function envelope(audio: AudioContext, start: number, length: number, volume: number) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(audio.destination);
    return gain;
  }

  return {
    /** 브라우저는 사용자가 누른 뒤에만 소리를 허용한다. */
    unlock() {
      if (!context) {
        context = new AudioContext();
        noise = context.createBuffer(1, context.sampleRate * 1.2, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      void context.resume();
    },
    setMuted(value: boolean) {
      muted = value;
    },
    play(sounds: Sound[]) {
      if (!context || !noise || muted) return;
      for (const sound of new Set(sounds)) {
        for (const tone of TONES[sound] ?? []) {
          const start = context.currentTime + (tone.delay ?? 0);
          const oscillator = context.createOscillator();
          oscillator.type = tone.type;
          oscillator.frequency.setValueAtTime(tone.from, start);
          oscillator.frequency.exponentialRampToValueAtTime(tone.to, start + tone.length);
          oscillator.connect(envelope(context, start, tone.length, tone.volume));
          oscillator.start(start);
          oscillator.stop(start + tone.length);
        }
        const blast = BLASTS[sound];
        if (blast) {
          const source = context.createBufferSource();
          source.buffer = noise;
          const filter = context.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = blast.cutoff;
          source.connect(filter).connect(envelope(context, context.currentTime, blast.length, blast.volume));
          source.start();
          source.stop(context.currentTime + blast.length);
        }
      }
    },
    close() {
      void context?.close();
      context = null;
    },
  };
}
