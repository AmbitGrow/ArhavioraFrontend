# Railway: frontend (staging and production)

Requirements for deploying this storefront and admin app as a Railway service. This file only describes configuration; it does not provision anything.

Intended production origins (one registrable domain):

| Service | Origin |
|---|---|
| Frontend | `https://arhaviora.com` |
| Backend API | `https://api.arhaviora.com/api/v1` |

The initial public release is **browsing-only**: no order creation, payment initiation or cancellation, either in the UI (`VITE_PURCHASING_ENABLED`) or on the server (`COMMERCE_ENABLED`).

## Build and serve

| Item | Value |
|---|---|
| Install | `npm ci` (devDependencies are required: `vite` builds **and** serves) |
| Build command | `npm run build` (set in `railway.json`) |
| Output directory | `dist/` |
| Start command | `npm run start` → `vite preview` (set in `railway.json`) |
| Port | `PORT` (Railway sets it; `vite.config.js` binds `0.0.0.0:$PORT`, `strictPort`) |
| Allowed hosts | `vite preview` answers 403 to any other `Host`. Allowed: `RAILWAY_PUBLIC_DOMAIN` (set by Railway), the host of `VITE_SITE_URL` (e.g. `arhaviora.com`), and `PREVIEW_ALLOWED_HOSTS` (comma-separated, e.g. `www.arhaviora.com` or a staging custom domain). Every custom domain attached to the service must be covered. |
| SPA fallback | Built in: unknown paths such as `/orders/<id>` or `/admin/products` return `index.html` |
| robots | `public/robots.txt` disallows `/admin`, `/cart`, `/checkout`, `/account`, `/orders`, `/wishlist`, `/login`, `/register` |

`vite preview` is Vite's static server for built output. If staging should use a dedicated static server instead, the build output is unchanged; only the start command differs.

`vite` is a devDependency. If Railway prunes devDependencies after the build, `vite preview` will be missing at start-up. In that case, either keep devDependencies at runtime or switch the start command to a static server.

## Build-time variables (service variables, available during the build)

Vite inlines `VITE_*` variables into the bundle **at build time**. Changing one requires a rebuild and redeploy.

| Variable | Staging | Production | Notes |
|---|---|---|---|
| `VITE_API_BASE_URL` | `https://<staging-backend-host>/api/v1` | `https://api.arhaviora.com/api/v1` | Must include `/api/v1`. `/health` is derived from the same origin. No localhost default exists in code. |
| `VITE_PURCHASING_ENABLED` | `false` | `false` | The single frontend release switch (`src/config/release.js`). Purchasing is **off unless exactly `true`**. It hides Buy Now and checkout progression, shows the ordering-unavailable notice on `/checkout`, and blocks order creation, payment initiation and retry, and customer and admin cancellation. Cart, wishlist, personalization and Gift Box saving stay available. Set `true` only after explicit commerce release acceptance, together with backend `COMMERCE_ENABLED=true`. |
| `VITE_ALLOW_INDEXING` | *(unset)* | `true` | Unset means every page is `noindex, nofollow`. Set `true` **only** for the production build on `arhaviora.com`. |
| `VITE_SITE_URL` | *(unset)* | `https://arhaviora.com` | Canonical URLs, and adds `arhaviora.com` to the preview host allowlist. Leave unset on staging. |
| `VITE_WHATSAPP_NUMBER` | `917904654700` | `917904654700` | Product Owner approved (+91 79046 54700 → `https://wa.me/917904654700`). Empty hides all WhatsApp links. |

The bundle contains no secrets: Razorpay, SMTP and JWT secrets live only in the backend.

## Runtime variables (read by `vite preview` at start-up)

| Variable | Value |
|---|---|
| `PORT` | Set by Railway. |
| `VITE_SITE_URL` | Also read at start-up for the host allowlist (production: `https://arhaviora.com`). |
| `PREVIEW_ALLOWED_HOSTS` | Extra hosts for custom domains, comma-separated. Production: `www.arhaviora.com` (if attached). |

## Backend settings the frontend depends on (owner: backend)

These variable names match the backend `develop` `.env.example`. Required variables stop the server from starting when they are missing.

1. **`COMMERCE_ENABLED=false`.** This is the server-side browsing-only enforcement (backend #505). It refuses order creation, payment initiation, and customer and admin cancellation. It is the real security boundary; the frontend switch is UI containment only.
2. **`CORS_ORIGIN`** must list the frontend's **exact** origin(s), with credentials enabled. Production: `https://arhaviora.com`, plus `https://www.arhaviora.com` only if that host is served. Staging: the staging frontend origin. No wildcards.
3. **Session cookies.** Auth cookies are `httpOnly`, `secure` in production and `sameSite: 'strict'`, with no `Domain` attribute (host-only on the API host). Do not weaken these.
   - `arhaviora.com` and `api.arhaviora.com` share one registrable domain, so they are the **same site**. The browser sends the API's strict cookies on credentialed requests from the storefront. No backend cookie change is needed.
   - Two `*.up.railway.app` subdomains are **different sites**, because `up.railway.app` is on the Public Suffix List. Strict cookies are not sent there: login appears to succeed but every authenticated request fails. Staging must therefore also use one registrable custom domain for frontend and backend (e.g. `staging.arhaviora.com` and `api-staging.arhaviora.com`). Do not switch to `sameSite: 'none'` to work around this.
4. **`PUBLIC_MEDIA_BASE_URL`** (required). Product image URLs are absolute URLs built from it. It must be the backend's public origin (production: `https://api.arhaviora.com/media-files`), never `localhost`. Local data currently holds `http://localhost:5000/media-files/...`.
5. **SMTP** (required): `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` and `CONTACT_TO_EMAIL`. The Contact form depends on them.
6. **Razorpay** test keys, the webhook secret and a publicly reachable `/api/v1/payments/webhook` are needed only before payment testing. They are not used while `COMMERCE_ENABLED=false`.
7. **Rate limit.** The default `RATE_LIMIT_MAX=100` per 15 minutes per IP is easily exhausted by one browsing session of this SPA, which makes several API calls per page. Review it.

## SEO

- Only the production build on `arhaviora.com` sets `VITE_ALLOW_INDEXING=true` and `VITE_SITE_URL=https://arhaviora.com`.
- Every other build (staging, preview, local) emits `noindex, nofollow` on every page and no canonical URL.
- Private pages (account, cart, checkout, orders, admin, auth, not found) are `noindex` even in production, and are disallowed in `robots.txt`.

## Before production publication (Product Owner decisions, not done here)

- **Policy effective date.** Set `POLICY_EFFECTIVE_DATE` in `src/content/pages.js` to the actual publication date (shown on Privacy, Terms, Shipping, Cancellation and Returns). Do not invent it earlier. While it is `null`, no date is shown.
- **GSTIN.** Do not display or ship it until GST registration is verified. `BUSINESS.gstin` in `src/content/contact.js` holds no value until then.
- **Prepaid-refund and cancellation wording.** The Cancellation page wording stays on publication hold until the backend payment corrections (#463) pass Razorpay test-mode acceptance. Paid-order cancellation remains disabled independently (`PAID_CANCELLATION_ENABLED = false` in `Orders.jsx` and `AdminOrders.jsx`). While purchasing is disabled, the purchasing-related policy pages (Terms, Shipping, Cancellation, Returns) show a browsing-only notice above the unchanged approved text.
- **Production build.** `VITE_PURCHASING_ENABLED=false`, `VITE_ALLOW_INDEXING=true`, `VITE_SITE_URL=https://arhaviora.com` and `VITE_API_BASE_URL=https://api.arhaviora.com/api/v1`. Backend: `COMMERCE_ENABLED=false` and `CORS_ORIGIN=https://arhaviora.com`.
