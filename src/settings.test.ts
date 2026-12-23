import { describe, expect, it } from 'vitest';
import { DEFAULTS, parseSettings, type Settings } from './settings';

describe('parseSettings', () => {
  it('keeps valid settings', () => {
    const settings: Settings = {
      minutes: 25,
      sound: 'soft',
      strokes: 6,
      volume: 0,
      aligned: true,
    };
    expect(parseSettings(settings)).toEqual(settings);
  });

  it.each([null, 'broken', { minutes: 'x', sound: 'gong', strokes: 2, volume: 500, aligned: 1 }])(
    'falls back to the defaults for %j',
    (value) => {
      expect(parseSettings(value)).toEqual(DEFAULTS);
    },
  );
});
