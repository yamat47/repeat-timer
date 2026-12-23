import { describe, expect, it } from 'vitest';
import { clampMinutes, firstRing, formatRemaining, MINUTE, ringAfter } from './schedule';

const at = (hours: number, minutes: number, seconds = 0): number =>
  new Date(2026, 0, 15, hours, minutes, seconds).getTime();

describe('clampMinutes', () => {
  it.each([
    [5, 5],
    [2.6, 3],
    [-3, 1],
    [999, 180],
    [Number.NaN, 5],
    [0, 5],
  ])('turns %d into %d', (value, expected) => {
    expect(clampMinutes(value)).toBe(expected);
  });
});

describe('firstRing', () => {
  it('is one interval after the start', () => {
    expect(firstRing(at(10, 2, 30), 5 * MINUTE, false)).toBe(at(10, 7, 30));
  });

  it('is the next multiple of the interval when aligned to the clock', () => {
    expect(firstRing(at(10, 2, 30), 5 * MINUTE, true)).toBe(at(10, 5));
  });

  it('is a whole interval away when started exactly on a multiple', () => {
    expect(firstRing(at(10, 5), 5 * MINUTE, true)).toBe(at(10, 10));
  });
});

describe('ringAfter', () => {
  it('is one interval after a ring that has just happened', () => {
    expect(ringAfter(at(10, 5), at(10, 5), 5 * MINUTE)).toBe(at(10, 10));
  });

  it('skips the rings missed while the computer slept', () => {
    expect(ringAfter(at(10, 5), at(10, 23), 5 * MINUTE)).toBe(at(10, 25));
  });
});

describe('formatRemaining', () => {
  it.each([
    [5 * MINUTE, '05:00'],
    [59_001, '01:00'],
    [1, '00:01'],
    [0, '00:00'],
    [-500, '00:00'],
    [180 * MINUTE, '180:00'],
  ])('shows %d ms as %s', (milliseconds, expected) => {
    expect(formatRemaining(milliseconds)).toBe(expected);
  });
});
