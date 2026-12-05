# Thriftology

**Know what it's worth before you buy it.**

**Live site: [thriftology.vercel.app](https://thriftology.vercel.app)**

![Thriftology dashboard](docs/screenshots/dashboard.jpg)

Thriftology is a camera-first workspace for thrift resellers: sign in with Google, scan a find, and track your inventory, photos, margins and sales. It's one Next.js app on Vercel: the pages, plus server routes under `/api/v1` that talk to Supabase (Auth, Postgres and Storage) as the signed-in user.

## How it fits together

- **Sign-in:** Google through Supabase Auth. The browser keeps the session and sends its access token to `/api/v1/*`.
- **Server routes** (`src/app/api/v1`): verify the token against the project's published signing keys, then query Supabase **as that user**, so the database's row-level security limits every request to the user's own rows and files. No secret key is needed anywhere.
- **Database rules** (`supabase/migrations`): per-user access, recording a sale when an item is marked sold, at most 4 photos per item, profiles created at sign-up, and the dashboard stats.
- **Photos:** resized in the browser, uploaded straight to a private Storage bucket with one-time links, and shown through links that expire after an hour.

## Set up Supabase (once)

1. Create a project, then a **private** Storage bucket named `item-photos` (5 MB limit; `image/jpeg`, `image/png`, `image/webp`).
2. Make sure the **Data API** is on with the `public` schema exposed (Project Settings > Data API).
3. Run each file in [`supabase/migrations`](supabase/migrations), oldest first, in the SQL Editor.
4. Free projects pause after about a week without activity. The [Keep Supabase awake](.github/workflows/keep-supabase-awake.yml) GitHub Action pings the database every 3 days to prevent that; it needs the `keepalive` migration.
5. Turn on Google sign-in (Authentication > Sign In / Providers) and add your site's URLs under Authentication > URL Configuration.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the two values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (public by design) |
| `GOOGLE_VISION_API_KEY` | Optional, **server-only**. Google Cloud API key restricted to the Cloud Vision API, for logo detection. Without it, the app uses tag reading alone |
| `SUPABASE_SECRET_KEY` | Optional, **server-only**. A Supabase secret key, used only by the logo route to update the shared logo-check counter, which no user may call directly. Needed for logo detection |

The `NEXT_PUBLIC_` values are inlined into the browser bundle at build time, so they must be set in Vercel's project settings before a deploy, and must never hold a secret key. The others stay on the server.

## API

All routes need `Authorization: Bearer <Supabase access token>`. Prices are whole centavos (`485000` = ₱4,850).

| Method | Path | What it does |
| --- | --- | --- |
| GET / PATCH | `/api/v1/me` | Your profile; update `display_name` or `currency` |
| GET | `/api/v1/items` | Your items, newest first, with photos. Query: `status`, `category`, `per_page` (1–100), `page` |
| POST | `/api/v1/items` | Add an item (201) |
| GET / PATCH / DELETE | `/api/v1/items/{id}` | One item; change fields; delete (soft) |
| POST | `/api/v1/items/{id}/photos/upload-url` | One-time upload link for `content_type` |
| POST | `/api/v1/items/{id}/photos` | Record an uploaded photo by its `path` (201) |
| DELETE | `/api/v1/items/{id}/photos/{photoId}` | Delete a photo and its file |
| PATCH | `/api/v1/items/{id}/photos` | Reorder photos: `order` lists every photo id once (204) |
| GET | `/api/v1/stats/summary` | Dashboard numbers; `timezone` sets when the month starts |
| POST | `/api/v1/vision/logos` | Logo detection for 1–2 base64 JPEGs; answers a `status` (`ok`, `limited`, `unavailable`, `error`) and `logos` |

Another user's item, a deleted item and a malformed id all answer 404.

## What it does

- **Google sign-in** through Supabase. Signed-out visitors see only the sign-in screen; each account has its own private inventory.
- **Dashboard** with inventory value, items in stock, average margin and this month's sales from the API, a 7-day sales chart from items marked sold, and quick stats.
- **Inventory** with search, category tabs, status filters and sorting by newest, profit or price.
- **Scan dialog**: take or upload up to 4 photos (resized to 1600 px in the browser and uploaded straight to private storage), then enter the details.
- **Tag reading**: the scan dialog reads the text on your tag photos with [Tesseract.js](https://github.com/naptha/tesseract.js), on the device, and fills in the brand (from a list of common resale brands, in [`src/lib/tag-parse.ts`](src/lib/tag-parse.ts)) and the size, only where those fields are empty. Its English data (a few MB) downloads on first use and is cached.
- **Logo detection**: the first two photos of a new item are also checked with [Google Cloud Vision](https://cloud.google.com/vision) logo detection, through the app's server. A confident logo match wins over the tag text. A counter in the database (`claim_vision_scans`, callable only by the server) allows 60 images a day and 900 a month, under Vision's free 1,000, so it never costs anything; past the limit the app quietly falls back to tag reading.
- **Photos** can be added, removed and reordered when editing an item; the first is the cover.
- **Item menu**: edit details, mark as listed, sold or draft, or delete.
- **Installable**: add it to your phone's home screen to open it full-screen like an app.

### Scan flow

| Capture a find | Review and save |
| --- | --- |
| ![Scan dialog with photo upload](docs/screenshots/scan-capture.jpg) | ![Item details from the sample result](docs/screenshots/scan-details.jpg) |

## Limitations

The "Worth a second look" market insight and the scan dialog's "Try a sample result" are illustrative. Tag reading recognises printed text only, not the item itself, and only brands on its list; marketplace pricing isn't connected yet.

## Validation

```bash
npm test        # tag-parsing tests
npm run lint
npm run build
```
