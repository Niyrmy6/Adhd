import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build works on GitHub Pages (/Adhd/) or opened from any folder.
export default defineConfig({ base: './', plugins: [react()] });
