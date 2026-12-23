export const SOUNDS = ['bell', 'beep', 'soft'] as const;
export type Sound = (typeof SOUNDS)[number];

export interface Ring {
  /** Milliseconds until it starts, by the audio clock. */
  startsIn(): number;
  cancel(): void;
}

export interface Chime {
  /** Browsers start audio only from a click, so call this in a click handler first. */
  unlock(): void;
  /** Asks for the audio clock to run again after the browser or a phone call has stopped it. */
  keepAlive(): void;
  /** Volume from 0 to 100. */
  setVolume(volume: number): void;
  ringIn(milliseconds: number, sound: Sound, times: number): Ring;
  /** Cancels every ring, including one that is sounding. */
  silence(): void;
}

interface Tone {
  wave: OscillatorType;
  /** Seconds. */
  attack: number;
  /** Seconds. */
  length: number;
  /** Frequency in hertz and peak gain of each partial. */
  partials: readonly (readonly [frequency: number, gain: number])[];
}

const TONES: Record<Sound, Tone> = {
  bell: {
    wave: 'sine',
    attack: 0.01,
    length: 0.85,
    partials: [
      [880, 0.5],
      [1760, 0.25],
      [2637, 0.12],
    ],
  },
  beep: { wave: 'square', attack: 0.01, length: 0.35, partials: [[1000, 0.25]] },
  soft: {
    wave: 'sine',
    attack: 0.08,
    length: 0.85,
    partials: [
      [523, 0.5],
      [659, 0.3],
    ],
  },
};

const SECONDS_BETWEEN_STROKES = 0.9;
/** A start time that has already passed would cut off the attack. */
const SHORTEST_DELAY = 0.02;

/**
 * Rings through the Web Audio API.
 *
 * Rings are booked on the audio clock ahead of time, because a page in a background tab has its
 * timers slowed down and would start the sound late.
 */
export function createChime(): Chime {
  let audio: { context: AudioContext; master: GainNode } | undefined;
  let volume = 0;
  const rings = new Set<Ring>();

  const open = (): { context: AudioContext; master: GainNode } => {
    if (audio === undefined) {
      const context = new AudioContext();
      const master = context.createGain();
      master.connect(context.destination);
      audio = { context, master };
      applyVolume();
    }
    return audio;
  };

  // Squared, because loudness is not heard in proportion to the gain.
  const applyVolume = (): void => {
    if (audio !== undefined) audio.master.gain.value = (volume / 100) ** 2;
  };

  const keepAlive = (): void => {
    if (audio === undefined || audio.context.state === 'running') return;
    // Refused outside a click in some browsers. The next call tries again.
    audio.context.resume().catch(() => undefined);
  };

  return {
    unlock() {
      open();
      keepAlive();
    },
    keepAlive,
    setVolume(value) {
      volume = value;
      applyVolume();
    },
    ringIn(milliseconds, sound, times) {
      const { context, master } = open();
      const tone = TONES[sound];
      const start = context.currentTime + Math.max(SHORTEST_DELAY, milliseconds / 1000);
      const output = context.createGain();
      output.connect(master);

      let last: OscillatorNode | undefined;
      for (let stroke = 0; stroke < times; stroke += 1) {
        const from = start + stroke * SECONDS_BETWEEN_STROKES;
        for (const [frequency, gain] of tone.partials) {
          const oscillator = context.createOscillator();
          const envelope = context.createGain();
          oscillator.type = tone.wave;
          oscillator.frequency.value = frequency;
          envelope.gain.setValueAtTime(0, from);
          envelope.gain.linearRampToValueAtTime(gain, from + tone.attack);
          envelope.gain.exponentialRampToValueAtTime(0.001, from + tone.length);
          oscillator.connect(envelope).connect(output);
          oscillator.start(from);
          oscillator.stop(from + tone.length);
          last = oscillator;
        }
      }

      const ring: Ring = {
        startsIn: () => (start - context.currentTime) * 1000,
        cancel() {
          output.disconnect();
          rings.delete(ring);
        },
      };
      rings.add(ring);
      last?.addEventListener('ended', () => ring.cancel());
      return ring;
    },
    silence() {
      for (const ring of rings) ring.cancel();
    },
  };
}
