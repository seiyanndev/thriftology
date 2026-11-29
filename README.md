# Thriftology

**Know what it's worth before you buy it.**

**Live site: [thriftology.vercel.app](https://thriftology.vercel.app)**

![Thriftology dashboard](docs/screenshots/dashboard.jpg)

Thriftology is a camera-first workspace for thrift resellers: sign in with Google, scan a find, and track your inventory, photos, margins and sales. This repo is the Next.js frontend; the data lives behind the [Thriftology API](https://github.com/seiyanndev/thriftology-api) (Laravel on Supabase).

## Run locally

You'll need the API running too (see its README), and a Supabase project with Google sign-in enabled.

```bash
npm install
cp .env.example .env.local   # then fill in the three values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use `localhost`, not `127.0.0.1`: the API only accepts browser requests from the origins it lists.

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (public by design) |
| `NEXT_PUBLIC_API_URL` | Thriftology API base URL, e.g. `http://127.0.0.1:8000` |

These are inlined into the browser bundle at build time, so they must be set in Vercel's project settings before a deploy, and must never hold a secret key.

## What it does

- **Google sign-in** through Supabase. Signed-out visitors see only the sign-in screen; each account has its own private inventory.
- **Dashboard** with inventory value, items in stock, average margin and this month's sales from the API, a 7-day sales chart from items marked sold, and quick stats.
- **Inventory** with search, category tabs, status filters and sorting by newest, profit or price.
- **Scan dialog**: take or upload up to 4 photos (resized to 1600 px in the browser and uploaded straight to private storage), then enter the details.
- **Item menu**: edit details, mark as listed, sold or draft, or delete.

### Scan flow

| Capture a find | Review and save |
| --- | --- |
| ![Scan dialog with photo upload](docs/screenshots/scan-capture.jpg) | ![Item details from the sample result](docs/screenshots/scan-details.jpg) |

## Limitations

The "Worth a second look" market insight and the scan dialog's "Try a sample result" are illustrative. No vision model, OCR or marketplace pricing is connected yet; those are the next milestone after launch. Editing an item doesn't yet add or remove its photos.

## Validation

```bash
npm run lint
npm run build
```
