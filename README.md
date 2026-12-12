# Jupiter Novels

## Vercel storefront demo

[Open the shop](https://jupiter-novels.vercel.app/). Vercel builds the public demo from main using `node build-vercel.mjs` and serves only `dist/storefront`. The shopping cart stays in the browser. Test checkout does not transmit or save the delivery form. To update this demo, edit catalog.json, contact.json and assets in the repository. The local manager and database are separate. The server build below requires its own hosting and authentication before accepting real orders.

## Preview the shop

Open Jupiter-Novels.html in a browser. It contains all artwork, product data and styling. The standalone preview keeps changes in that browser when local storage is available. Checkout records a test order without retaining customer details. It cannot receive customer orders from another device.

## Run the full shop locally

Use Node.js 24 or newer. No package downloads are needed.

1. Extract the ZIP to a writable folder.
2. On Windows double-click Start-Shop.cmd. Alternatively run `node server.mjs` from the extracted directory.
3. Open [the shop](http://127.0.0.1:4173/) and select **Manage shop** in the footer. Keep the terminal open while using the shop. Stop it with Ctrl+C.

The local server allows owner access for anyone on the same computer. It binds to loopback only. Do not expose it through a proxy or tunnel. The server saves catalog changes, uploaded photos, contact settings and orders in store.sqlite. Back up that file securely with the server stopped. Local data does not sync into a hosted copy.

## Manage products and orders

- In **Products**, choose **New product** or **Edit**. Enter a whole-rupee price, theme, description and specifications. Upload a square JPG, PNG or WebP photo. The shop optimises it before saving. Turn off **Show in shop** to archive an item. Select **Feature on homepage** for the featured grid. The first visible product in each category supplies its category image.
- **Orders** contains the order reference, delivery details, line items and total. Expand an order and select its new status. Dispatch and customer communication are manual.
- **Contact** controls the email and Instagram username in the footer.

## Hosting and launch

The server build targets a Cloudflare Worker with a D1 database named DB. Run `node build.mjs` and `node scripts/validate-artifact.mjs`. The Worker bundle is dist/server/index.js. The build includes the database migration from drizzle/0000_shop.sql. Apply it to the hosted database before serving traffic if the host does not manage migrations.

Set ADMIN_EMAIL in the trusted Sites environment to the owner's authenticated email. Hosted administration remains disabled until configured. Owner checks rely on Sites authentication at the gateway. For another provider, replace that check with verified server-side authentication before deployment. Never trust identity headers from a public client.

Before opening to customers, confirm the contact email and Instagram handle. Replace the eight sample products and generated product mockups, including the illustrative calendar grids. Confirm INR pricing, the 20-unit per-product limit, free shipping within India and cash on delivery. No payment gateway or automated email is configured. Add approved shipping, returns and privacy terms, set up order monitoring, backups and rate limiting, and test on physical devices.

## Development

- `node test.mjs` runs in-memory storefront and server checks, with no changes to actual orders.
- index.html, shop.js and shop.css contain the interface. Assets are local. catalog.json and contact.json set the defaults.
- backend.js handles orders, image uploads and owner operations. server.mjs is the local SQLite adapter.
- To regenerate the offline preview, create an outputs directory beside this source directory and run `node build.mjs --preview`.
