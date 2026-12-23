import { defineConfig } from 'vite';
// Relative paths, so the same build works at a site root or in a subfolder (GitHub Pages).
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 } });
