export const MINUTE = 60_000;

const MIN_MINUTES = 1;
const MAX_MINUTES = 180;
const DEFAULT_MINUTES = 5;

/** Whole minutes from 1 to 180. Anything that is not a number, or is 0, becomes 5. */
export function clampMinutes(value: number): number {
  const minutes = Math.round(value) || DEFAULT_MINUTES;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, minutes));
}

/**
 * The first ring after `now`: one interval later, or, when aligned to the clock, the next
 * multiple of the interval counted from local midnight.
 */
export function firstRing(now: number, interval: number, aligned: boolean): number {
  if (!aligned) return now + interval;
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  return midnight + (Math.floor((now - midnight) / interval) + 1) * interval;
}

/** The first ring after `now` on the grid that `ring` belongs to. Rings missed in between are skipped. */
export function ringAfter(ring: number, now: number, interval: number): number {
  return ring + (Math.floor((now - ring) / interval) + 1) * interval;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** `mm:ss`, rounded up so that 00:00 appears only when the time is up. */
export function formatRemaining(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
