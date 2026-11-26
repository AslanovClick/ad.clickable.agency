# Clickable advertiser cabinet: clickable demo

A static, clickable prototype of the Clickable advertiser cabinet
(ad.clickable.agency) for showing to advertisers. It has the same sections and
URLs as the real cabinet, in English and Ukrainian, and runs on test data.

- **Test data only.** The account ("Demo Advertiser", `demo@clickable.agency`),
  campaigns, ad blocks, statistics, messages and payments come from a fixed seed.
  No real network requests are made, and no real money can be paid.
- **Everything happens in the browser.** Whatever a visitor creates or changes is
  saved in their own browser's `localStorage` (key `clickable-demo:v2`). Other
  visitors don't see it, and it never reaches a server.
- **Languages:** `/en/...` (default) and `/uk/...`. The `EN / UK` switch in the top
  bar keeps the current page and query.
- The login form comes prefilled with demo credentials. Any valid e-mail address and any non-empty password will log you in.

## Requirements

Node.js 24 and npm 11 (other recent Node versions will likely work).

## Run locally

```bash
npm i
npm run dev        # http://localhost:3000 (redirects to /en/)
```

## Build

```bash
npm run build      # static site in out/
npx serve out      # preview the build at http://localhost:3000
```

`npm run build` runs `next build` (static export: `output: 'export'`,
`trailingSlash: true`) and then `scripts/fix-segment-files.mjs`. On Windows,
Next 16 writes the client router's RSC segment files (`__next.*.txt`) into
nested folders instead of flat dotted file names. The client router then gets
404s for them and falls back to full page loads. The script flattens those
files. On Linux and macOS (including Vercel) the export is already flat, and the
script does nothing.

## Deploy

### Vercel (recommended)

1. Import the repository in Vercel.
2. Framework preset: **Next.js** (auto-detected). Keep the defaults: build
   command `npm run build`, output from the static export (`out/`).
3. No environment variables are needed, and no `vercel.json`.
4. Deploy. `/` redirects to `/en/`, which opens the login page.

### Any static hosting

Run `npm run build` and upload the contents of `out/` (Netlify, Cloudflare
Pages, S3 + CloudFront, GitHub Pages, nginx…). The host has to:

- serve `index.html` for directory URLs: `/en/advertiser/home/` →
  `en/advertiser/home/index.html` (most static hosts do this by default; for
  nginx use `try_files $uri $uri/index.html =404;`);
- serve `.txt` files as-is (`text/plain`). These are the RSC payloads for
  client-side navigation;
- optionally use `404.html` as the not-found page.

Pages with a record id use a query string (`/en/advertiser/campaign/edit/?id=3`),
so campaigns and ad blocks created during the demo open fine on a static host. No rewrites are
needed.

## Reset the demo data

- In the app: account menu (top right) → **Reset demo data** → **Reset data**.
- Or clear the site data in the browser, or run
  `localStorage.removeItem('clickable-demo:v2')` in the console and reload.

## Tests

```bash
npm test                          # unit tests (Vitest + Testing Library)
npx playwright install chromium   # once
npm run build && npm run test:e2e # e2e (Playwright) against out/ served on :4173
```

The e2e suite opens every route in both languages: HTTP 200, a localized
`<title>`, no `console.error`/page errors, and no `NaN`, `undefined` or raw
message keys in the visible text. It also runs the main flows: log in and create
a campaign, create a mobile ad block with the promo wizard (On review → Active),
recharge and simulate a payment, switch EN → UK on a page with a query, and reset
the demo data.

## Project layout

- `src/app/[locale]/...`: routes mirroring the original cabinet URLs.
- `src/features/*`: screens (campaigns, ad blocks, statistics, dashboard,
  balance, profile, auth, …).
- `src/components/ui`, `src/components/shell`: the UI kit and the app shell.
- `src/lib/data`: seed, Zustand store (persisted to `localStorage`),
  statistics, statuses.
- `messages/en.json`, `messages/uk.json`: all UI strings.
