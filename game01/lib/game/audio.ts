import type { Sound } from "./engine.ts";

type Tone = { type: OscillatorType; from: number; to: number; length: number; volume: number; delay?: number };
type Blast = { length: number; cutoff: number; volume: number };

function melody(notes: number[], gap: number, length: number, volume: number, type: OscillatorType = "square"): Tone[] {
  return notes.map((note, i) => ({ type, from: note, to: note, length, volume, delay: i * gap }));
}

const TONES: Partial<Record<Sound, Tone[]>> = {
  start: melody([392, 523, 659, 784], 0.09, 0.14, 0.12),
  shot: [{ type: "square", from: 1250, to: 420, length: 0.07, volume: 0.07 }],
  bomb: [{ type: "sine", from: 900, to: 180, length: 0.48, volume: 0.22 }],
  hit: [{ type: "square", from: 520, to: 90, length: 0.14, volume: 0.1 }],
  blast: [{ type: "sine", from: 150, to: 40, length: 0.32, volume: 0.45 }],
  clang: [
    { type: "triangle", from: 2100, to: 1700, length: 0.1, volume: 0.16 },
    { type: "square", from: 3150, to: 2900, length: 0.05, volume: 0.05 },
  ],
  enemyShot: [{ type: "triangle", from: 340, to: 620, length: 0.09, volume: 0.13 }],
  item: melody([784, 988, 1175, 1568], 0.06, 0.12, 0.13),
  shield: [
    { type: "sawtooth", from: 220, to: 880, length: 0.22, volume: 0.12 },
    { type: "triangle", from: 1320, to: 440, length: 0.35, volume: 0.18, delay: 0.08 },
  ],
  crash: [{ type: "sawtooth", from: 420, to: 45, length: 0.8, volume: 0.22 }],
  nest: melody([660, 880, 1100, 1320, 1760], 0.08, 0.12, 0.13),
  extend: melody([523, 659, 784, 1047, 784, 1047], 0.1, 0.16, 0.13),
  boss: [0, 0.42, 0.84].flatMap((delay) => [
    { type: "sawtooth", from: 440, to: 620, length: 0.2, volume: 0.12, delay },
    { type: "sawtooth", from: 620, to: 440, length: 0.2, volume: 0.12, delay: delay + 0.2 },
  ]),
  clear: melody([392, 523, 659, 784, 1047], 0.13, 0.24, 0.2, "triangle").map((tone) => ({
    ...tone,
    delay: (tone.delay ?? 0) + 0.3,
  })),
  over: melody([523, 440, 349, 262], 0.22, 0.34, 0.22, "triangle"),
};

const BLASTS: Partial<Record<Sound, Blast>> = {
  hit: { length: 0.18, cutoff: 2800, volume: 0.25 },
  blast: { length: 0.34, cutoff: 1100, volume: 0.5 },
  crash: { length: 1, cutoff: 1500, volume: 0.55 },
  clear: { length: 1.1, cutoff: 800, volume: 0.65 },
};

export function createAudio() {
  let context: AudioContext | null = null;
  let output: AudioNode | null = null;
  let noise: AudioBuffer | null = null;
  let muted = false;

  function envelope(audio: AudioContext, to: AudioNode, start: number, length: number, volume: number) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(to);
    return gain;
  }

  return {
    /** 브라우저는 사용자가 누른 뒤에만 소리를 허용한다. */
    unlock() {
      if (!context) {
        context = new AudioContext();
        // 전체를 키우되, 소리가 겹칠 때 찢어지지 않도록 눌러 준다.
        const compressor = context.createDynamicsCompressor();
        const master = context.createGain();
        master.gain.value = 1.4;
        master.connect(compressor).connect(context.destination);
        output = master;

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
      if (!context || !output || !noise || muted) return;
      for (const sound of new Set(sounds)) {
        for (const tone of TONES[sound] ?? []) {
          const start = context.currentTime + (tone.delay ?? 0);
          const oscillator = context.createOscillator();
          oscillator.type = tone.type;
          oscillator.frequency.setValueAtTime(tone.from, start);
          oscillator.frequency.exponentialRampToValueAtTime(tone.to, start + tone.length);
          oscillator.connect(envelope(context, output, start, tone.length, tone.volume));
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
          source.connect(filter).connect(envelope(context, output, context.currentTime, blast.length, blast.volume));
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
