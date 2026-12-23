// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { setupTimer } from './app';
import type { Chime, Ring } from './chime';

const START = new Date(2026, 0, 15, 10, 2, 30).getTime();

/** Books rings on a clock that can stop, as the audio clock does while a computer sleeps. */
class FakeChime implements Chime {
  booked: { at: number; sound: string; strokes: number }[] = [];
  stoppedFor = 0;
  unlock = vi.fn<() => void>();
  keepAlive = vi.fn<() => void>();
  setVolume = vi.fn<(volume: number) => void>();

  private now(): number {
    return Date.now() - this.stoppedFor;
  }

  ringIn(milliseconds: number, sound: string, strokes: number): Ring {
    const ring = { at: this.now() + milliseconds, sound, strokes };
    this.booked.push(ring);
    return {
      startsIn: () => ring.at - this.now(),
      cancel: () => {
        this.booked = this.booked.filter((other) => other !== ring);
      },
    };
  }

  silence(): void {
    this.booked = [];
  }
}

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Expected #${id}`);
  return found;
}

const click = (id: string): void => element(id, HTMLButtonElement).click();
const text = (id: string): string => element(id, HTMLElement).textContent;

function setMinutes(value: string): void {
  const input = element('minutes', HTMLInputElement);
  input.value = value;
  input.dispatchEvent(new Event('change'));
}

function align(): void {
  const input = element('aligned', HTMLInputElement);
  input.checked = true;
  input.dispatchEvent(new Event('change'));
}

describe('setupTimer', () => {
  let chime: FakeChime;
  let hold: ReturnType<typeof vi.fn<(on: boolean) => void>>;
  let tick: () => void;

  const pass = (seconds: number): void => {
    for (let second = 0; second < seconds; second += 1) {
      vi.advanceTimersByTime(1000);
      tick();
    }
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    localStorage.clear();
    // The real page is the fixture, so renaming an id in index.html without updating app.ts
    // fails here.
    document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
    chime = new FakeChime();
    hold = vi.fn<(on: boolean) => void>();
    tick = setupTimer(document, chime, { hold });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps ringing at the interval until it is stopped', () => {
    click('main');
    expect(chime.booked.map((ring) => ring.at)).toEqual([START + 300_000]);

    pass(600);
    expect(text('status')).toContain('2 回鳴りました');
    expect(chime.booked.at(-1)?.at).toBe(START + 900_000);

    click('stop');
    expect(chime.booked).toEqual([]);
    expect(text('remaining')).toBe('05:00');
  });

  it('shows the remaining time in the tab title while it runs', () => {
    click('main');
    pass(90);
    expect(document.title).toBe('03:30 くり返しタイマー');

    click('stop');
    expect(document.title).toBe('くり返しタイマー');
  });

  it('resumes with the time that was left when it was paused', () => {
    click('main');
    pass(90);
    click('main');
    expect(chime.booked).toEqual([]);

    pass(1000);
    expect(text('remaining')).toBe('03:30');

    const resumedAt = Date.now();
    click('main');
    expect(chime.booked.map((ring) => ring.at)).toEqual([resumedAt + 210_000]);
  });

  it('keeps the number of rings through a pause and resets it on a stop', () => {
    click('main');
    pass(301);
    click('main');
    click('main');
    expect(text('status')).toContain('1 回鳴りました');

    click('stop');
    click('main');
    expect(text('status')).toContain('0 回鳴りました');
  });

  it('resumes at a round clock time when aligned to the clock', () => {
    align();
    click('main');
    click('main');
    pass(200);
    click('main');
    expect(chime.booked.map((ring) => ring.at)).toEqual([new Date(2026, 0, 15, 10, 10).getTime()]);
  });

  it('keeps the screen on only while it runs', () => {
    click('main');
    expect(hold).toHaveBeenLastCalledWith(true);
    click('main');
    expect(hold).toHaveBeenLastCalledWith(false);
    click('main');
    expect(hold).toHaveBeenLastCalledWith(true);
    click('stop');
    expect(hold).toHaveBeenLastCalledWith(false);
  });

  it('starts the interval over when it is changed while running', () => {
    click('main');
    pass(60);
    setMinutes('10');
    expect(chime.booked.map((ring) => ring.at)).toEqual([START + 660_000]);
  });

  it('corrects an interval that is out of range', () => {
    setMinutes('999');
    expect(element('minutes', HTMLInputElement).value).toBe('180');
    expect(text('remaining')).toBe('180:00');
  });

  it('does not count a ring that the sleeping computer missed', () => {
    click('main');
    pass(60);
    vi.advanceTimersByTime(720_000);
    chime.stoppedFor = 720_000;
    tick();
    expect(text('status')).toContain('0 回鳴りました');
    expect(chime.booked).toHaveLength(1);
    expect(text('remaining')).toBe('02:00');
  });

  it('remembers the settings', () => {
    setMinutes('25');
    align();
    setupTimer(document, chime, { hold });
    expect(element('minutes', HTMLInputElement).value).toBe('25');
    expect(element('aligned', HTMLInputElement).checked).toBe(true);
  });
});
