import { defineConfig } from 'vite';
// Relative paths, so the same build works at a site root or in a subfolder (GitHub Pages).
// Four pages: the bar itself, the one you open on a Mac to put its screen in the office, a test for game controllers, and the dream house. Nothing links to the last two.
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'mac.html', 'pad.html', 'dream.html'] } } });
