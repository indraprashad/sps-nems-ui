import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import process from 'node:process'

// BASE_PATH lets the GitHub Pages build live under /<repo>/; local dev stays at /.
const base = process.env.BASE_PATH || '/'

export default defineConfig(({ mode }) => ({
  base,
  esbuild: {
    // Strip any console/debugger statements (including ones pulled in from
    // dependencies) from the production bundle so nothing gets logged to
    // the browser console in prod.
    drop: mode === 'production' ? ['console', 'debugger'] : [],
  },
  build: {
    // Never ship source maps in production — they reveal the original,
    // uncompiled source (and any inline comments) to anyone with the URL.
    sourcemap: false,
    rollupOptions: {
      output: {
        // Default Vite naming embeds the component/page name in each chunk's
        // filename (e.g. AuditLogs-xxxx.js), which leaks the app's internal
        // page/feature list to anyone reading the bundle or its dependency
        // map. Hash-only names avoid that without affecting behavior.
        entryFileNames: 'assets/app-[hash].js',
        chunkFileNames: 'assets/chunk-[hash].js',
        assetFileNames: 'assets/asset-[hash][extname]',
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'National Animal Biosecurity Assessment System',
        short_name: 'NABAS',
        description: 'National Animal Biosecurity Assessment System',
        theme_color: '#10463A',
        background_color: '#FBFAF6',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'Bfda-Logo.png', sizes: '192x192', type: 'image/png' },
          { src: 'Bfda-Logo.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        // Precache all build output
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // Don't try to cache API requests in the service worker —
        // offline API caching is handled by the app-level IndexedDB layer.
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/api\//],
        // Default cap is 2 MiB; some bundled images (e.g. footer-bg) exceed that.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
    },
  },
}))
