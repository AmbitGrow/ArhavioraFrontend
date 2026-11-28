import { defineConfig } from 'vite';

// Build settings are Vite's defaults (output: dist/). Only `vite preview` is
// configured, so the built SPA can be served on Railway: it binds to the port
// Railway assigns, falls back to index.html for client routes, and accepts the
// service's public domain (RAILWAY_PUBLIC_DOMAIN is provided by Railway at runtime).
export default defineConfig({
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    strictPort: true,
    allowedHosts: process.env.RAILWAY_PUBLIC_DOMAIN ? [process.env.RAILWAY_PUBLIC_DOMAIN] : [],
  },
});
