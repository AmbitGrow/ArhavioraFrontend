# Railway staging: frontend

Requirements for deploying this storefront and admin app as a Railway service. This file only describes configuration; it does not provision anything.

## Build and serve

| Item | Value |
|---|---|
| Install | `npm ci` (devDependencies are required: `vite` builds **and** serves) |
| Build command | `npm run build` (set in `railway.json`) |
| Output directory | `dist/` |
| Start command | `npm run start` → `vite preview` (set in `railway.json`) |
| Port | `PORT` (Railway sets it; `vite.config.js` binds `0.0.0.0:$PORT`) |
| Allowed hosts | `vite preview` answers 403 to any other `Host`. Allowed: `RAILWAY_PUBLIC_DOMAIN` (set by Railway), the host of `VITE_SITE_URL` (e.g. `arhaviora.com`), and `PREVIEW_ALLOWED_HOSTS` (comma-separated, e.g. `www.arhaviora.com` or a staging custom domain). Every custom domain attached to the service must be covered. |
| SPA fallback | Built in: unknown paths such as `/orders/<id>` or `/admin/products` return `index.html` |
| robots | `public/robots.txt` disallows `/admin`, `/cart`, `/checkout`, `/account`, `/orders`, `/wishlist`, `/login`, `/register` |

`vite preview` is Vite's static server for built output. If staging should use a dedicated static server instead, the build output is unchanged; only the start command differs.

If Railway prunes devDependencies after the build, `vite preview` will be missing at start-up. In that case, either keep devDependencies at runtime or switch the start command to a static server.

## Build-time variables (service variables, available during the build)

Vite inlines `VITE_*` variables into the bundle **at build time**. Changing one requires a rebuild and redeploy.

| Variable | Staging value | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `https://<staging-backend-host>/api/v1` | Must include `/api/v1`. `/health` is derived from the same origin. No localhost default exists in code. |
| `VITE_ALLOW_INDEXING` | *(unset)* | Staging must stay unset so every page is `noindex`. Set `true` only for the production build on `arhaviora.com`. |
| `VITE_SITE_URL` | *(unset)* | Production: `https://arhaviora.com` (canonical URLs). Leave unset on staging. |
| `VITE_WHATSAPP_NUMBER` | `917904654700` | Product Owner approved (+91 79046 54700 → `https://wa.me/917904654700`). Empty hides all WhatsApp links. |

The bundle contains no secrets: Razorpay, SMTP and JWT secrets live only in the backend. The Razorpay `keyId` reaches the browser at payment time from `POST /payments/initiate`.

## Runtime variables (read by `vite preview` at start-up)

| Variable | Value |
|---|---|
| `PREVIEW_ALLOWED_HOSTS` | Extra hosts for custom domains, comma-separated. Production: `www.arhaviora.com` (if attached); `arhaviora.com` is already allowed through `VITE_SITE_URL`. |

## Backend settings the frontend depends on (owner: backend)

1. **`CORS_ORIGIN`** must include the frontend's exact origin, e.g. `https://<frontend>.up.railway.app` (comma-separated list, credentials enabled).
2. **Session cookies, which block staging as currently configured.** Auth cookies are `httpOnly`, `secure` in production and `sameSite: 'strict'`. `*.up.railway.app` is on the Public Suffix List, so a frontend and backend on two `up.railway.app` subdomains are **different sites**, and the browser will not send `strict` cookies on API calls: login appears to succeed but every authenticated request fails. One of these is required:
   - serve frontend and backend under one registrable domain (custom domains, e.g. `shop.example.com` and `api.example.com`), or
   - a backend change to `sameSite: 'none'` plus `secure: true` (a security decision for the backend owner).
3. **Product image URLs** are absolute URLs stored by the backend (local data currently holds `http://localhost:5000/media-files/...`). Staging must store and serve image URLs on the staging backend's public origin.
4. **SMTP** (`SMTP_*`, `EMAIL_FROM`, `CONTACT_TO_EMAIL`) must be set or the backend will not start.
5. **Razorpay** test keys and webhook secret, plus a publicly reachable `/api/v1/payments/webhook`, are needed before payment can be tested.
6. **Rate limit**: the default `RATE_LIMIT_MAX=100` per 15 minutes per IP is easily exhausted by one browsing session of this SPA (several API calls per page). Review it for staging.

## Before production publication

- Set `POLICY_EFFECTIVE_DATE` in `src/content/pages.js` to the actual publication date (shown on Privacy, Terms, Shipping, Cancellation and Returns). Do not invent it earlier.
- Set `BUSINESS.gstin.verified = true` in `src/content/contact.js` only after GST registration is verified.
- Production build: `VITE_ALLOW_INDEXING=true` and `VITE_SITE_URL=https://arhaviora.com`.
- The prepaid-refund and cancellation wording (Cancellation page) stays on publication hold until the backend payment corrections (#463) pass Razorpay test-mode acceptance; paid-order cancellation remains disabled in the UI (`PAID_CANCELLATION_ENABLED = false`) until then.
