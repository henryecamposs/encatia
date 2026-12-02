import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

const APP_BUILD_ID =
  (process.env.CF_PAGES_COMMIT_SHA && process.env.CF_PAGES_COMMIT_SHA.slice(0, 8)) ||
  new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);

function injectSwVersionPlugin(buildId: string): Plugin {
  return {
    name: 'encatia-inject-sw-version',
    apply: 'build',
    closeBundle() {
      const distSwPath = path.resolve(__dirname, 'dist/sw.js');
      if (fs.existsSync(distSwPath)) {
        const content = fs.readFileSync(distSwPath, 'utf-8');
        fs.writeFileSync(
          distSwPath,
          content.replace(/__ENCATIA_SW_VERSION__/g, buildId),
          'utf-8',
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), injectSwVersionPlugin(APP_BUILD_ID)],
  define: {
    __APP_BUILD_ID__: JSON.stringify(APP_BUILD_ID),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          tanstack: ['@tanstack/react-query', '@tanstack/react-table'],
          supabase: ['@supabase/supabase-js'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
          leaflet: ['leaflet', 'react-leaflet'],
          icons: ['lucide-react', 'qrcode.react'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    testTimeout: 15000,
  },
});
