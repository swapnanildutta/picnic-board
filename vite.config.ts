import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative base works out of the box on both Cloudflare Pages root and GitHub Pages subpaths
  base: process.env.VITE_BASE_PATH || './',
});
