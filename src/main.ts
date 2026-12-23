import '@fontsource/zen-maru-gothic/500.css';
import '@fontsource/zen-maru-gothic/700.css';
import './style.css';
import { setupTimer } from './app';
import { createChime } from './chime';
import { createScreenLock } from './wake-lock';

const tick = setupTimer(document, createChime(), createScreenLock());

// Browsers slow down the timers of a background tab, but not those of its workers.
const ticker = new Worker(new URL('./ticker.ts', import.meta.url), { type: 'module' });
ticker.addEventListener('message', tick);
