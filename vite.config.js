import { defineConfig } from 'vite';
// Relative paths, so the same build works at a site root or in a subfolder (GitHub Pages).
// Five pages: the bar itself, the one you open on a Mac to put its screen in the office, a test for game controllers, the dream house, and the OYM Room. Nothing links to the last three.
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'mac.html', 'pad.html', 'dream.html', 'oym.html'] } } });
