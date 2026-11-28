# Thriftology

**Know what it's worth before you buy it.**

**Live demo: [thriftology.vercel.app](https://thriftology.vercel.app)**

![Thriftology dashboard](docs/screenshots/dashboard.jpg)

Thriftology is a camera-first workspace for thrift resellers. This first milestone is a responsive Next.js web preview with a dashboard, searchable inventory, and an item-capture flow.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## What's in this preview

- Reseller dashboard with sample sales, inventory, and sourcing insight cards.
- Searchable inventory with category filters and estimated profit per item.
- Mobile-friendly scan dialog with camera/photo upload, editable item details, and a sample-result path.
- Save-to-inventory flow for trying the interaction end to end. Items you add are kept in your browser across reloads, and "Reset to sample data" on the inventory page restores the original sample.

### Scan flow

| Capture a find | Review and save |
| --- | --- |
| ![Scan dialog with photo upload](docs/screenshots/scan-capture.jpg) | ![Item details from the sample result](docs/screenshots/scan-details.jpg) |

## Preview limitations

Dashboard figures and the sample identification are illustrative. No vision model, OCR, marketplace pricing, authentication, API, or database is connected. Inventory changes are saved in the browser's `localStorage`, with photos resized to about 900 px, so they survive a reload but stay on that one browser and device. They are not synced to an account and are lost if site data is cleared. This is not a production data store.

The next integration milestone is a Laravel REST API backed by Supabase Auth, Postgres, and Storage, followed by asynchronous image/OCR identification and source-linked marketplace pricing.

## Validation

```bash
npm run lint
npm run build
```
