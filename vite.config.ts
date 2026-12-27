import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative URLs, so the build works from any folder on a static host.
  base: './',
  plugins: [
    vue(),
    VitePWA({
      // An update waits until the user agrees to reload, so it never interrupts a half-filled form.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Drawdown',
        short_name: 'Drawdown',
        description: 'Pour-over recipes and how they tasted',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#16130f',
        theme_color: '#16130f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'] },
})
