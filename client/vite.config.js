import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Semua request ke /api diteruskan ke server Node.js
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
});
