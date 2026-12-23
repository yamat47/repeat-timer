import { SOUNDS, type Sound } from './chime';
import { clampMinutes } from './schedule';

const KEY = 'repeat-timer';

export const STROKES = [1, 3, 6, 12] as const;

export interface Settings {
  minutes: number;
  sound: Sound;
  /** How many times the sound repeats each time the timer rings. */
  strokes: number;
  volume: number;
  /** Ring at round clock times such as 10:00 and 10:05. */
  aligned: boolean;
}

export const DEFAULTS: Settings = {
  minutes: 5,
  sound: 'bell',
  strokes: 3,
  volume: 70,
  aligned: false,
};

/** Any value that is missing or out of range becomes its default. */
export function parseSettings(value: unknown): Settings {
  const saved: Partial<Record<keyof Settings, unknown>> =
    typeof value === 'object' && value !== null ? value : {};
  const volume = Number(saved.volume ?? DEFAULTS.volume);
  return {
    minutes: clampMinutes(Number(saved.minutes)),
    sound: SOUNDS.find((sound) => sound === saved.sound) ?? DEFAULTS.sound,
    strokes: STROKES.find((strokes) => strokes === saved.strokes) ?? DEFAULTS.strokes,
    volume: volume >= 0 && volume <= 100 ? volume : DEFAULTS.volume,
    aligned: saved.aligned === true,
  };
}

/** The saved settings, or the defaults when there are none or storage is blocked. */
export function loadSettings(): Settings {
  try {
    return parseSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage is blocked or full. The timer works without it.
  }
}
