import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built app run from any folder.
// When the real API exists, add: server: { proxy: { '/api': 'http://localhost:3001' } }
export default defineConfig({
  plugins: [react()],
  base: './'
});
