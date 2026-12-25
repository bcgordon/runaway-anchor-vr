import { defineConfig } from 'vite';
// Relative paths, so the same build works at a site root or in a subfolder (GitHub Pages).
// Three pages: the bar itself, the one you open on a Mac to put its screen in the office, and a test for game controllers, which nothing links to.
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], worker: { format: 'es' }, build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'mac.html', 'pad.html'] } } });
