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
- Save-to-inventory flow for trying the interaction end to end.

### Scan flow

| Capture a find | Review and save |
| --- | --- |
| ![Scan dialog with photo upload](docs/screenshots/scan-capture.jpg) | ![Item details from the sample result](docs/screenshots/scan-details.jpg) |

## Preview limitations

Dashboard figures and the sample identification are illustrative. No vision model, OCR, marketplace pricing, authentication, API, or database is connected. Inventory changes and uploaded photos are kept in client-side memory and are lost when the page reloads; this is not yet a production data store.

The next integration milestone is a Laravel REST API backed by Supabase Auth, Postgres, and Storage, followed by asynchronous image/OCR identification and source-linked marketplace pricing.

## Validation

```bash
npm run lint
npm run build
```
