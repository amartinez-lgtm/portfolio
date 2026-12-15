# Avelino Martinez — Portfolio + XYZ Store

Personal portfolio and 3D print store for Avelino Martinez. Built with React + Vite + TypeScript, deployed on Cloudflare Pages.

**Live URLs:**
- Portfolio: https://levallc.com
- XYZ Store: https://levallc.com/store
- NFC Token page: https://levallc.com/token

---

## Stack

- **Framework:** React 18 + TypeScript
- **Build tool:** Vite 5 (multi-page portfolio, store, gallery, wholesale and token)
- **Styling:** Plain CSS with CSS custom properties (no Tailwind, no CSS-in-JS)
- **3D viewer:** Three.js + ThreeMFLoader (lazy-loaded, loads `.3mf` files)
- **Deployment:** Cloudflare Pages (auto-deploys on push to `main`)
- **Repo:** https://github.com/amartinez-lgtm/portfolio

## Local Development

```bash
npm ci
npm run dev       # http://localhost:5173
npm run build     # output → dist/
npm run preview   # preview the production build locally
npm test          # pricing + validation unit tests (Node's built-in runner)
npm run test:e2e  # full stack: real Pages runtime + browser (needs `npm run build` first)
```

## Portfolio

Use Node 24 for the test runner. The personal site uses the main entry point
and the Pages fallback for `/work`, `/about`, `/build-log`, `/leva` and detail pages.
Store, token, wholesale and gallery each have their own entry point.

- Edit `src/data/profile.ts` for the company name, current title and contact links.
- Edit `src/data/projects.ts` for public case studies and build notes.
- See `src/App.tsx` for page composition and `src/portfolio.css` for portfolio styles.
- The token page has a separate AI assistant, configured with `ANTHROPIC_API_KEY`.

### Contact form

Set the Resend secret `RESEND_API_KEY` and verified sender `RESEND_FROM` in Pages.
The destination defaults to the public profile address. Set `CONTACT_NOTIFY_EMAIL`
to override it. The form preserves the inquiry and offers an email draft when
delivery is unconfirmed, including on the Vite server without Pages Functions.
Keep secret values out of Git. Browser tests mock both provider outcomes.

## Store and token

**Store content** lives in `src/data/store.ts`.
- `StoreProduct[]` — 6 physical products, each with 3D model config
- To add a product: upload `.3mf` to `public/products/`, add entry to `storeProducts[]`
- To enable STL download: set `stlStatus: 'available'` and `downloadUrl` on the product

**Token page content** — edit directly in `src/token/TokenPage.tsx`:
- `NAV_ITEMS` array — nav card links and subtitles
- `ACHIEVEMENT_SKILLS` array — skill chips in achievement card
- Sections marked with `/* EDIT: */` comments

## 3D Model Orientation

Models are exported from Onshape. Three.js uses Y-up coordinates.
- Export with Y-axis pointing up in the CAD workspace
- If orientation needs fixing, append `?calibrate` to the store URL while viewing a product — exposes rotation buttons and live value readout
- Bake final values into `model3d.rotationX/Y/Z` in `store.ts`

## Deployment

Cloudflare Pages watches `main`. Every push deploys in ~60 seconds.

Build settings:
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Node version:** 20 (`NODE_VERSION=20` env var)

`public/_redirects` handles:
- `/token` → `token/index.html`
- `/store` → `store/index.html`
- SPA catch-all: `/* /index.html 200`

## Wholesale quote pages

The catalog at `/wholesale/` links to shareable, no-index pages for retail buyers: `/wholesale/<slug>` (live:
`/wholesale/soap-dispenser`). Pricing, minimums, quick quantities, and terms all
live in **one place** — `src/data/wholesale.ts`. Change the price or minimum
there and both the page and the server pick it up.

Submissions go to `POST /api/wholesale-request` (a Cloudflare Pages Function,
same pattern as `/api/chat`). The server revalidates everything and recalculates
the subtotal from `src/data/wholesale.ts` — nothing about money is trusted from
the browser.

### Configuring where requests go

Set **at least one** of these in the Cloudflare Pages project
(Settings → Environment variables / Secrets). With none set, the form disables
itself and points buyers at `levallcworks@gmail.com` — it never fakes a success.

| Variable | Purpose |
|---|---|
| `WHOLESALE_WEBHOOK_URL` | HTTPS endpoint that receives the request JSON (Zapier, Make, a Google Apps Script web app…) |
| `WHOLESALE_WEBHOOK_SECRET` | Optional. Sent as `x-xyz-webhook-secret` so the receiver can verify the call |
| `RESEND_API_KEY` + `WHOLESALE_NOTIFY_EMAIL` | Email notification via Resend's REST API (no npm package needed). Both required |
| `RESEND_FROM` | Optional `From:` header, e.g. `XYZ Wholesale <wholesale@levallc.com>` |
| `WHOLESALE_REQUESTS` | Optional KV namespace binding — persists every request |

`GET /api/wholesale-request` reports only whether a destination is configured.
It never returns URLs, keys, or the notification address.

### Testing the submission flow

`npm run test:e2e` builds nothing itself — run `npm run build` first. It then
boots a stand-in order receiver plus the real Cloudflare Pages runtime
(`wrangler pages dev`) and drives three suites: the Function's validation,
pricing, spam guards, and delivery handling; the gallery, tabs, copy link, and
quantity maths in a real browser; and the whole submit path from form to a row
landing in the receiver — including the case where delivery fails and the page
must NOT report success.

Copy `.dev.vars.example` to `.dev.vars` to point a local run at your own
receiver. `.dev.vars` is gitignored.

### Google Sheet receiver

`docs/wholesale-apps-script.gs` is a ready-to-paste Google Apps Script that
appends each request as a row in a spreadsheet. Setup steps are in the file
header. It needs no Google credential on the site's side — the script runs as
you, and Cloudflare only holds the `/exec` URL and a shared secret.

## Project videos

Add a public, client-approved MP4 (H.264 with AAC for narration) and a matching
JPEG poster under `public/reels/`, or use direct media URLs with CORS enabled.
In `src/data/reels.ts`, add a title, video path and poster path in
`productVideos` under the store product ID or in `projectVideos` under
the case study slug. Only the corresponding detail view shows the film. Include the URL of
an English WebVTT file in `captions` for voiceovers. Both landscape and vertical
clips work. Keep private footage and account credentials out of the checkout.
