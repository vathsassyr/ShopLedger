# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express point-of-sale app. `server.js` configures the HTTP app and mounts the route modules in `routes/`. Business logic is in `lib/` (pricing, tax, coupons, orders, inventory, Khata ledger, reporting, persistence, and invoice rendering). The browser UI and assets are in `public/`; `config.js` contains shop, tax, inventory, and coupon settings. `data/db.json` is the local application store. `docs/` contains project documentation and diagrams. There is no separate test directory in the current repository.

## Build, Test, and Development Commands

- `npm start` — start the app with Node at the configured port (defaults to 3000).
- `npm test` — currently a placeholder that exits with “no test specified”; it does not run tests.

There is no build, lint, or formatting script configured. The app uses the dependencies declared in `package.json`.

## Coding Style & Naming Conventions

Follow the existing CommonJS and Express patterns. Use two spaces for indentation, single-quoted strings, semicolons, and `var` declarations to match the current JavaScript. Name files in lowercase (`pricing.js`, `orders.js`), export library functions through `exports.name`, and define endpoints in the corresponding route module. Keep route handlers focused on request handling and put reusable business rules in `lib/`.

## Testing Guidelines

No test framework, test files, or coverage requirement is present. For a behavior change, add focused automated coverage when introducing a test setup, and document how to run it. Until then, manually check the affected workflow (for example, order placement, cancellation, Khata settlement, or GST reconciliation) and record what was checked in the pull request. Do not treat `npm test` as verification; it is currently a placeholder.

## Commit & Pull Request Guidelines

Recent commits use short, lowercase summaries without a conventional prefix, such as `invoice page for accountant` and `support hsn gst slabs and coupon maxDiscount caps`. Keep commit subjects concise and action-oriented. Pull requests should explain the behavior change, note relevant routes/modules and data effects, link an issue when one exists, and include screenshots for visible UI changes. State verification performed and call out any data migration or configuration implications.

## Security & Configuration Tips

Keep credentials and environment-specific settings out of source control. `config.js` currently contains shop settings and a fixed admin key; treat these as deployment-sensitive. `data/db.json` is application data, so preserve it when changing persistence logic and avoid committing real customer or transaction data.
