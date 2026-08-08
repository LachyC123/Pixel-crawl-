import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs so a built dist/ works wherever it is served from -
  // the repo root, a project sub-path on GitHub Pages, or an itch.io upload.
  // The default of '/' hardcodes the site root and 404s everywhere else.
  base: './',
  server: {
    // Fail loudly if 5173 is taken rather than silently moving to another port,
    // which makes "it did not load" much harder to diagnose.
    strictPort: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
