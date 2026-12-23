import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative, so the same build works at https://repeat-timer.yamat47.me/ and under
  // https://yamat47.github.io/repeat-timer/, whichever GitHub Pages serves it from.
  base: './',
  // The Japanese font is split into about 120 files per weight, of which a visitor needs a few.
  // Inlined, the small ones would reach every visitor inside the stylesheet.
  build: { assetsInlineLimit: 0 },
  // The dev server runs in a container, so it has to listen beyond the container's loopback.
  server: { host: true },
  preview: { host: true },
});
