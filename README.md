# Ukweli Ministries

Website for **Ukweli Ministries** — a Swahili-speaking Church of Christ in Iowa City, IA, and a media ministry reaching East Africa and beyond. *Ukweli* means **truth**.

Implemented from the Claude Design mock “Ukweli Ministries webpage mock” (`Ukweli Ministries.dc.html`).

## Structure

- `index.html` — home page (self-contained HTML/CSS/JS, no build step)
- `about.html` — who we are: confession, the four ministries, leadership, reach and numbers (moved off the home page to keep it short)
- `gallery.html` — photo gallery with category filters and a lightbox
- `baptism-certificate.html` — anyone requests a bilingual (English/Swahili) baptism certificate with a passport photo cropped in the browser (35 × 45 mm); admins approve it in `admin.html`, then the requester's private link prints it
- `admin.html` — upload/manage gallery photos and videos (requires the Rust server)
- `assets/` — logo, ministry photos, video thumbnails, app screenshots
- `server/` — Rust (Axum) backend: static hosting, photo & video uploads, newsletter signups
- `design/` — original Claude Design sources for reference

## Run

**With the Rust backend** (enables uploads from `/admin.html` and newsletter capture):

```sh
UKWELI_ADMIN_TOKEN=your-secret PORT=8080 cargo run --release --manifest-path server/Cargo.toml
# open http://localhost:8080 — run from the repo root
```

If `UKWELI_ADMIN_TOKEN` is unset, the server generates a token and prints it at startup.
Uploads land in `data/uploads/` (+ `data/gallery.json`); newsletter emails in `data/subscribers.jsonl`. The `data/` directory is gitignored.

API: `GET /api/gallery` (returns `{ items, people }` with curated event categories and exact duplicates removed) · `GET /api/label-audit` (downloads a complete picture-label checklist) · `POST /api/upload` (multipart: token, photo/video file, cat, label, cap; photos ≤20 MB, videos ≤500 MB) · `POST /api/delete` (JSON: token, id) · `POST /api/subscribe` (JSON: email).

**Static only** (no uploads — gallery shows the built-in photos, newsletter stores locally in the browser):

```sh
python3 -m http.server 8000
```

## Baptism certificates (one-time setup)

Run `supabase/baptism_certificates.sql` once in the Supabase SQL editor. It creates the `baptism_certificates` table (RLS on, no anon access) and the private `certificates` photo bucket. The feature reuses existing functions to stay under the Vercel Hobby 12-function limit: `api/submit.js?step=cert-sign|cert` (public request and private-link view), `api/pending.js?kind=certificates` and `api/moderate.js` with `kind: "certificate"` (admin review).

For an existing certificate database, apply `supabase/baptism_certificate_shipping.sql` before deploying the optional physical-certificate mailing address form. The address is private to authenticated admins, who can review or correct it. The requester's private certificate link, printed certificate, and notification email never include the shipping address. Existing requests do not need an address and are unaffected.

Each new request emails everyone in `UKWELI_ADMIN_EMAILS` (`api/_lib/notify.js`) through Resend, installed from the Vercel Marketplace (`RESEND_API_KEY`). Set `NOTIFY_FROM` (e.g. `Ukweli Ministries <noreply@ukweliministries.org>`) once the domain is verified in Resend. A failed email never blocks the request.

## Leadership

- **Meshak Maliyabwana M.** — President & Media
- **Selemani Bulako** — Secretary · Overseer, USA & Europe
- **Barnaba Kabwe** — Treasurer · Youth Representative
- **Amosi Kaswahili** — Tanzania Overseer
- **Ishmael V. Ndayishimiye** — Director · Main Pastor, Ukweli Church of Christ Iowa City (ordained 2026)

## Notes

- Filled in: map (Google Maps embed), Watch-section video cards (real broadcasts + thumbnails), and app cards (live-site screenshots). Still placeholders awaiting real photos: hero image, leadership portraits, and the gallery tiles.
- The newsletter form saves to Supabase (`newsletter_subscribers`, see `supabase/newsletter_subscribers.sql`) through `api/submit.js?step=subscribe`, reached as `/api/subscribe` by a rewrite. The success message only shows once the server accepts the address. Admins see the list (and a copy-all button) in `admin.html`, served by `api/pending.js?kind=subscribers`.
- `/api/label-audit` is admin-only; the gallery shows its download button to signed-in admins.
- `vercel.json` also sets security headers, a one-day cache for images in `assets/`, and sends `www` to the bare domain. `robots.txt`, `sitemap.xml` and `404.html` live at the root.
- Home page photos are served from `assets/sm/` (right-sized copies); the full-size originals stay in `assets/`. `assets/share.jpg` is the 1200×630 link-preview image.
- Browser uploads to Storage send `cacheControl` (multipart) so files are cacheable; file names are unique, so the cache is long.
- “Give Once” and “Partner Monthly” open the approved PayPal donation page; monthly donors select the recurring option there. The Cash App button opens the approved cashtag.
