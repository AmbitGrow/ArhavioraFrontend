import { defineConfig } from 'vite';

// Build settings are Vite's defaults (output: dist/). Only `vite preview` is
// configured, so the built SPA can be served on Railway: it binds to the port
// Railway assigns, falls back to index.html for client routes, and accepts the
// hosts the service is reached on. `vite preview` rejects any other Host header
// with 403, so a custom domain must be listed:
// - RAILWAY_PUBLIC_DOMAIN: the service's *.up.railway.app domain (set by Railway);
// - VITE_SITE_URL: the production origin's host, e.g. arhaviora.com;
// - PREVIEW_ALLOWED_HOSTS: any further hosts, comma-separated (e.g. www.arhaviora.com
//   or a staging custom domain).
const hostOf = (url) => {
  try {
    return url ? new URL(url).hostname : null;
  } catch {
    return null;
  }
};

const allowedHosts = [
  process.env.RAILWAY_PUBLIC_DOMAIN,
  hostOf(process.env.VITE_SITE_URL),
  ...String(process.env.PREVIEW_ALLOWED_HOSTS || '').split(','),
]
  .map((host) => (host || '').trim())
  .filter(Boolean);

export default defineConfig({
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    strictPort: true,
    allowedHosts,
  },
});
