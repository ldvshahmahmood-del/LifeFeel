import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Content-Security-Policy for production builds only (the dev server needs inline/eval for hot reload).
// 'unsafe-inline' is allowed for STYLES only (React inline style attributes); scripts must come from our own origin.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "font-src 'self'", "connect-src 'self' https://*.supabase.co wss://*.supabase.co", "worker-src 'self'",
  "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ')
const cspPlugin = () => ({
  name: 'ppdk-csp',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
})

// Sandboxed "artifact" build (npm run build:artifact): relative URLs, no service worker, no own CSP
// (the host applies its own), output in dist-artifact/.
const ARTIFACT = process.env.VITE_ARTIFACT_BUILD === '1'
const artifactHtml = () => ({
  name: 'ppdk-artifact-html',
  transformIndexHtml: (html) => html.replace('</title>', `</title>
    <meta name="claude:search" content="A child-friendly learning app with a student portal and a teacher portal. Children play spoken, picture-based activities such as recognising emotions, counting and sorting, and earn points and stars. Teachers see progress, assign activities, manage rewards and view reports. Pastel, large buttons, demo data only." />`),
})

export default defineConfig({
  base: ARTIFACT ? './' : '/',
  build: ARTIFACT ? { outDir: 'dist-artifact' } : {},
  plugins: [
    ...(ARTIFACT ? [artifactHtml()] : [cspPlugin()]),
    react(),
    tailwindcss(),
    ...(ARTIFACT ? [] : [VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'LifeFeel',
        short_name: 'LifeFeel',
        description: 'Interactive learning activities for children, with progress tools for teachers.',
        theme_color: '#4a90d9',
        background_color: '#fffdf8',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // Precache the shell AND every lazy chunk, so any route opens offline.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    })]),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
