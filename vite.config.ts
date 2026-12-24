import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

/** The preview server sends the headers of production, so the E2E tests exercise them. */
const headers = Object.fromEntries(
  readFileSync(new URL('public/_headers', import.meta.url), 'utf8')
    .split('\n')
    .map((line) => /^\s+([\w-]+):\s*(.+?)\s*$/.exec(line))
    .filter((match) => match !== null)
    .map(([, name = '', value = '']) => [name, value]),
);

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeManifestIcons: false,
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,json}'] },
      manifest: {
        name: 'Suhayl',
        short_name: 'Suhayl',
        description: 'Horaires de prière, qibla et mosquées, hors ligne et sans compte',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#faf4e4',
        theme_color: '#faf4e4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  preview: { headers },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
