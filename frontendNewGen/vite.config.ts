import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api/ia va al backend local; `vite preview` usa el mismo proxy.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api/ia': 'http://127.0.0.1:3001' } },
});
