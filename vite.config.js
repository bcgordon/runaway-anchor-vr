import { defineConfig } from 'vite';
// Relative paths, so the same build works at a site root or in a subfolder (GitHub Pages).
// Two pages: the bar itself, and the one you open on a Mac to put its screen in the office.
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'mac.html'] } } });
