import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: resolve(__dirname, 'app.html'),
    },
  },
  server: {
    port: 5173,
    host: true,
    open: '/app.html',
  },
});
