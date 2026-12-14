import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this app from https://<user>.github.io/GoDutch/.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/GoDutch/' : '/',
  plugins: [react()],
}));
