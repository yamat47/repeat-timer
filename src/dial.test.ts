import { describe, expect, it } from 'vitest';
import { dialLabels, wedgePath } from './dial';

describe('wedgePath', () => {
  it('ends at the bottom for half of the dial', () => {
    expect(wedgePath(0.5)).toBe('M200 198L200.0 58.0A140 140 0 0 1 200.0 338.0Z');
  });

  it('takes the long way round for more than half', () => {
    expect(wedgePath(0.75)).toBe('M200 198L200.0 58.0A140 140 0 1 1 60.0 198.0Z');
  });
});

describe('dialLabels', () => {
  it('numbers every minute up to 12', () => {
    expect(dialLabels(5)).toEqual(['0', '1', '2', '3', '4']);
  });

  it('splits a longer interval into twelve steps', () => {
    expect(dialLabels(30).slice(0, 4)).toEqual(['0', '2.5', '5', '7.5']);
    expect(dialLabels(60)).toHaveLength(12);
  });
});
