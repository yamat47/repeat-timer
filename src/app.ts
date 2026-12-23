import { SOUNDS, type Chime, type Ring } from './chime';
import { drawScale, wedgePath } from './dial';
import { clampMinutes, firstRing, formatRemaining, MINUTE, ringAfter } from './schedule';
import { loadSettings, saveSettings, STROKES, type Settings } from './settings';
import type { ScreenLock } from './wake-lock';

type State =
  | { kind: 'idle' }
  | { kind: 'running'; next: number; rung: number; ring: Ring }
  | { kind: 'paused'; remaining: number; rung: number };

/** How far, in milliseconds, a booked ring may be from its time before it is booked again. */
const DRIFT_ALLOWED = 300;
/** A ring this close is left alone, so that it is not cut off as it starts. */
const TOO_CLOSE_TO_MOVE = 1000;

const TITLE = 'くり返しタイマー';
const clock = new Intl.DateTimeFormat('ja-JP', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function findRequired<T extends Element>(root: ParentNode, selector: string, type: new () => T): T {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`Expected a ${type.name} matching ${selector}`);
  }
  return element;
}

/** Connects the page to the timer. Call the returned function several times a second. */
export function setupTimer(root: ParentNode, chime: Chime, screenLock: ScreenLock): () => void {
  const main = findRequired(root, '#main', HTMLButtonElement);
  const stop = findRequired(root, '#stop', HTMLButtonElement);
  const test = findRequired(root, '#test', HTMLButtonElement);
  const remaining = findRequired(root, '#remaining', HTMLElement);
  const status = findRequired(root, '#status', HTMLElement);
  const dial = findRequired(root, '#dial', SVGElement);
  const wedge = findRequired(root, '#wedge', SVGElement);
  const scale = findRequired(root, '#scale', SVGGElement);
  const minutes = findRequired(root, '#minutes', HTMLInputElement);
  const sound = findRequired(root, '#sound', HTMLSelectElement);
  const strokes = findRequired(root, '#strokes', HTMLSelectElement);
  const volume = findRequired(root, '#volume', HTMLInputElement);
  const aligned = findRequired(root, '#aligned', HTMLInputElement);

  let settings: Settings = loadSettings();
  let state: State = { kind: 'idle' };

  const interval = (): number => settings.minutes * MINUTE;
  const book = (next: number): Ring =>
    chime.ringIn(next - Date.now(), settings.sound, settings.strokes);

  const run = (next: number, rung: number): void => {
    if (state.kind === 'running') state.ring.cancel();
    state = { kind: 'running', next, rung, ring: book(next) };
    screenLock.hold(true);
  };

  const halt = (after: State): void => {
    chime.silence();
    screenLock.hold(false);
    state = after;
  };

  const render = (): void => {
    let left = interval();
    let message = 'スタートを押すと、止めるまで鳴り続けます。';
    let action = 'スタート';
    let title = TITLE;
    if (state.kind === 'running') {
      left = Math.max(0, state.next - Date.now());
      message = `次は ${clock.format(state.next)}。これまでに ${state.rung} 回鳴りました。`;
      action = '一時停止';
      title = `${formatRemaining(left)} ${TITLE}`;
    } else if (state.kind === 'paused') {
      left = state.remaining;
      message = `一時停止中です。これまでに ${state.rung} 回鳴りました。`;
      action = '再開';
      title = `一時停止中 ${formatRemaining(left)} ${TITLE}`;
    }
    remaining.textContent = formatRemaining(left);
    wedge.setAttribute('d', wedgePath(left / interval()));
    main.textContent = action;
    stop.disabled = state.kind === 'idle';
    // Screen readers announce every write to this element, even of the same text.
    if (status.textContent !== message) status.textContent = message;
    if (document.title !== title) document.title = title;
  };

  const shake = (): void => {
    dial.classList.remove('ringing');
    // Reading the layout makes the browser notice the removal, so the animation starts over.
    void dial.getBoundingClientRect();
    dial.classList.add('ringing');
  };

  const tick = (): void => {
    if (state.kind !== 'running') return;
    chime.keepAlive();
    const now = Date.now();
    const { next, ring } = state;
    const lag = ring.startsIn() - (next - now);
    if (now >= next) {
      // The audio clock stops while the computer sleeps. A ring that far behind would sound at a
      // meaningless time, so it is dropped and not counted.
      const heard = lag <= TOO_CLOSE_TO_MOVE;
      if (heard) shake();
      else ring.cancel();
      const following = ringAfter(next, now, interval());
      state = {
        kind: 'running',
        next: following,
        rung: state.rung + (heard ? 1 : 0),
        ring: book(following),
      };
    } else if (next - now > TOO_CLOSE_TO_MOVE && Math.abs(lag) > DRIFT_ALLOWED) {
      run(next, state.rung);
    }
    render();
  };

  main.addEventListener('click', () => {
    const now = Date.now();
    if (state.kind === 'running') {
      halt({ kind: 'paused', remaining: Math.max(0, state.next - now), rung: state.rung });
    } else {
      chime.unlock();
      const resumed = state.kind === 'paused' ? state : undefined;
      // An aligned timer goes back to the round clock times instead of the time that was left.
      const next =
        resumed !== undefined && !settings.aligned
          ? now + resumed.remaining
          : firstRing(now, interval(), settings.aligned);
      run(next, resumed?.rung ?? 0);
    }
    render();
  });

  stop.addEventListener('click', () => {
    halt({ kind: 'idle' });
    render();
    // The button is disabled now, which would drop the keyboard focus.
    main.focus();
  });

  test.addEventListener('click', () => {
    chime.unlock();
    chime.ringIn(0, settings.sound, settings.strokes);
  });

  const change = (changed: Partial<Settings>): void => {
    settings = { ...settings, ...changed };
    saveSettings(settings);
  };

  const restart = (): void => {
    if (state.kind === 'running') {
      run(firstRing(Date.now(), interval(), settings.aligned), state.rung);
    } else if (state.kind === 'paused') {
      state = { ...state, remaining: interval() };
    }
    render();
  };

  const rebook = (): void => {
    if (state.kind === 'running') run(state.next, state.rung);
  };

  minutes.addEventListener('change', () => {
    change({ minutes: clampMinutes(minutes.valueAsNumber) });
    minutes.value = String(settings.minutes);
    drawScale(scale, settings.minutes);
    restart();
  });
  aligned.addEventListener('change', () => {
    change({ aligned: aligned.checked });
    if (state.kind === 'running') restart();
  });
  sound.addEventListener('change', () => {
    change({ sound: SOUNDS.find((name) => name === sound.value) ?? settings.sound });
    rebook();
  });
  strokes.addEventListener('change', () => {
    change({
      strokes: STROKES.find((count) => String(count) === strokes.value) ?? settings.strokes,
    });
    rebook();
  });
  volume.addEventListener('input', () => {
    change({ volume: volume.valueAsNumber });
    chime.setVolume(settings.volume);
  });

  minutes.value = String(settings.minutes);
  sound.value = settings.sound;
  strokes.value = String(settings.strokes);
  volume.value = String(settings.volume);
  aligned.checked = settings.aligned;
  chime.setVolume(settings.volume);
  drawScale(scale, settings.minutes);
  render();

  return tick;
}
