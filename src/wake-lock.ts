export interface ScreenLock {
  /** Keeps the screen on, or lets it turn off again. */
  hold(on: boolean): void;
}

/** Does nothing in a browser without the Screen Wake Lock API. */
export function createScreenLock(): ScreenLock {
  let wanted = false;
  let pending = false;
  let sentinel: WakeLockSentinel | undefined;

  const acquire = async (): Promise<void> => {
    if (!('wakeLock' in navigator)) return;
    if (!wanted || pending || document.visibilityState !== 'visible') return;
    if (sentinel !== undefined && !sentinel.released) return;
    pending = true;
    try {
      sentinel = await navigator.wakeLock.request('screen');
      // The timer may have been stopped while the browser was answering.
      if (!wanted) await sentinel.release();
    } catch {
      // Refused, for example on a low battery. The timer runs without it.
    } finally {
      pending = false;
    }
  };

  // The browser drops the lock whenever the page is hidden and does not give it back.
  document.addEventListener('visibilitychange', () => void acquire());

  return {
    hold(on) {
      wanted = on;
      if (on) void acquire();
      else void sentinel?.release();
    },
  };
}
