# StockWise

## Project Overview

StockWise is a neo-brutalist industrial ERP for small businesses that need to manage stock, sales, inbound shipments, reports, and suppliers. It uses recent sales to estimate demand and identify which SKUs need replenishment.

[Open the live StockWise deployment](https://stockwise-nine-eta.vercel.app/landing-page/)

- **Stock integrity.** Sales use an atomic MongoDB `$inc` guarded by `currentStock: { $gte: quantity }` to prevent overselling. The sale record is saved in a separate write. Shipment receipt increments stock and records receipt in one transaction.
- **Local calendar dates.** Sale dates and shipment ETAs use `YYYY-MM-DD`. The browser sends its local date and time zone to the dashboard API so timestamped shipment activity is bucketed into the appropriate calendar day.
- **Live view refresh.** Successful writes emit `stockwise:data-updated` within the current browser tab. Dashboard metrics, sidebar counts, and the active view refetch their API data.
- **Portable reporting.** Reports support browser printing and Save as PDF, plus one-click CSV exports for sales, inventory, and shipments.

[Technical documentation](PROJECT_DOCUMENTATION.md) · [Manual API checks](test.md)

## Features Breakdown

| Module | Current features |
| --- | --- |
| **Dashboard** · `/dashboard` | The KPI strip shows **Today's Sales Revenue**, **Today's Profit**, **Today's Sales** (units), and **Items Needing Reorder** (Critical plus Reorder). The **Stock Movement** area chart toggles between 7D and 30D, and the **Inventory Health** donut breaks down SKUs by status. **Order Today** opens the order dialog for the highest-priority SKU. The delivery card shows the earliest in-transit shipment, labels it overdue, arriving today, or upcoming, and offers **Mark received**. **Expiring Soon** covers today through seven days ahead. |
| **Inventory** · `/inventory` | Tracks stock, average daily demand, reorder point, and days of stock by SKU. The statuses are **Healthy**, **Reorder**, **Critical**, and **No Data**. Search by item name or SKU and filter by **All**, **Critical**, or **Reorder**. The top-bar **Add Item** form accepts stock, lead time, safety stock, reorder quantity, unit price, unit profit, expiry, and an optional supplier. Removing an item also removes its sales and shipments. Each row's **Order** dialog uses the linked supplier's lead time rounded up to whole days, or the item's lead time for a direct order. The default arrival date is editable. |
| **Sales** · `/sales` | The ledger shows sale date, local 12-hour recording time, name, SKU, quantity, revenue, and profit. Search by SKU or item name. Use **Log Sale** in the top bar to choose an item, quantity, and sale date. The date defaults to today, and a successful write refreshes the ledger. New sales snapshot unit price and profit at entry. |
| **Shipments** · `/shipments` | Tracks shipment code, item, quantity, supplier, expected date, and status. Only in-transit shipments can be marked **Received** or **Not received**. Receipt adds stock once and contributes to the dashboard's restock series on the local receipt date. Marking a shipment not received changes only its status. |
| **Reports** · `/reports` | **7D**, **30D** (default), **All time**, and **Custom** control the sales P&L, shipment fulfillment audit, and SKU tables. P&L shows revenue, net profit, margin, and units moved. Inventory Valuation shows current stock value, potential profit, and Expiry Value at Risk through 30 days ahead. SKU Profitability & Dead Stock ranks sales by profit and lists items with no sales in the selected period. **Print / PDF** opens the browser print dialog. CSV exports cover the period's sales ledger, current inventory valuation, and the full shipment log. |
| **Suppliers** · `/suppliers` | Add, list, search, edit, and remove vendors. Each supplier has a name, optional phone and email, a default lead time in days, and linked SKUs. Assign suppliers from **Add Item** or manage links in the supplier editor. A SKU can link to one supplier at a time. Removing a supplier clears its links while retaining the inventory records. |
| **Authentication & Security** · `/register` and `/login` | Signup and login use bcrypt-hashed passwords and JWTs valid for 30 days. Protected workspace routes redirect to login if there is no session. The backend scopes inventory, sales, shipments, suppliers, and dashboard operations to the authenticated user and rate-limits authentication requests. |

Inventory and Dashboard divide units sold in the last 30 calendar days by 30 to estimate daily demand. The reorder point is daily demand × the item's `leadTimeDays` + safety stock. [Inventory calculations](FE/src/Inventory.jsx) · [Dashboard calculations](CE2/controllers/dashboardController.js)

The public landing page at `/` and `/landing-page` includes a stock preview, pricing information, and FAQs. Settings currently displays a placeholder at `/settings`. [Landing page](FE/src/pages/Landing.jsx) · [Application routes](FE/src/App.jsx)

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, and Vite 6. The public pages and workspace share a single Vite entry. |
| Backend | Node.js, Express 4, CommonJS, dotenv, CORS, and nodemon for development. |
| Database | MongoDB with Mongoose 8. Transaction-backed flows require a replica set or sharded cluster. |
| Styling and charts | CSS custom properties and CSS Modules, Space Grotesk, Inter, JetBrains Mono, Material Symbols, Recharts 3 for stock movement, and an SVG inventory health donut. |
| Authentication | bcryptjs for password hashing and jsonwebtoken for signing and verifying JWTs. |
| Deployment | Vercel serves the Vite build. Render runs the Express API. |

[Backend package](CE2/package.json) · [Frontend package](FE/package.json) · [Vite config](FE/vite.config.mjs)

## Repository Structure

```text
.
├── CE1/
│   ├── index.html                       Original landing page
│   ├── landing-page/, login/, signup/, dashboard/
│   ├── reorder-tool/                    Browser storage and legacy checks
│   ├── assets/, color_extractor.html
│   ├── archived-frontend/              Vanilla pages, styles, scripts, and assets from the previous frontend
│   ├── BEE Project/                     Historical design mockups and specifications
│   ├── unslop/                          Separate design tooling repository
│   └── README.md, vercel.json
├── CE2/
│   ├── server.js
│   ├── package.json, package-lock.json, .env.example
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── itemController.js
│   │   ├── saleController.js
│   │   ├── shipmentController.js
│   │   └── supplierController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Item.js
│   │   ├── Sale.js
│   │   ├── Shipment.js
│   │   └── Supplier.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── itemRoutes.js
│   │   ├── saleRoutes.js
│   │   ├── shipmentRoutes.js
│   │   └── supplierRoutes.js
│   └── utils/
│       ├── calendarDate.js
│       └── input.js
├── FE/
│   ├── index.html                      Vite application entry
│   ├── package.json, package-lock.json, .env.example
│   ├── vite.config.mjs, vercel.json
│   └── src/
│       ├── main.jsx, App.jsx           React mount and routes
│       ├── Dashboard.jsx, Inventory.jsx
│       ├── pages/                      Landing, login, registration, and workspace views
│       ├── components/                Workspace layout, shared forms, and dashboard panels
│       ├── styles/                    Route-scoped stylesheets
│       ├── services/                  API, session, date, and data-fetching helpers
│       └── assets/                    StockWise logo
├── .gitignore
├── package.json                        Root npm script shortcuts
├── vercel.json                         Repository-root Vercel configuration
├── PROJECT_DOCUMENTATION.md
├── README.md
└── test.md
```

## Database Models

All five models use MongoDB ObjectId identifiers and Mongoose `createdAt` and `updatedAt` timestamps.

| Model | Fields and defaults | Relationships and indexes |
| --- | --- | --- |
| **User** | Required `name`, `email`, and `password`, plus optional `businessName`. Email is trimmed and lowercased. Bcrypt hashes are excluded from API responses. | Unique `email`. |
| **Item** | Required `user`, trimmed `name`, and trimmed `sku`. `currentStock`, `leadTimeDays`, `safetyStock`, `reorderQty`, `unitPrice`, and `unitProfit` are nonnegative numbers and default to 0. `expiryDate` is a Date or null. `supplier` defaults to null. | References a `User` and optionally a `Supplier`. Unique index on `user` and `sku`, plus an index on `user` and `supplier`. |
| **Sale** | Required `user`, `item`, positive integer `quantitySold`, and a valid calendar `date` (`YYYY-MM-DD` string). Nonnegative `unitPriceAtSale` and `unitProfitAtSale` snapshots default to null for compatibility with older records. | References `User` and `Item`. Indexes cover account/date reads and account/item lookups. |
| **Shipment** | Required `user`, `item`, positive integer `quantity`, and a valid calendar `expectedDate` (`YYYY-MM-DD` string). `shipmentCode` defaults to a generated `SHP-` code. `supplierName` defaults to `Direct Supplier`. `status` defaults to `in_transit` and can become `received` or `not_received`. `receivedAt` is a Date or null. | References `User` and `Item`. Stores the supplier name as text. Indexes cover account/status/date reads and account/item lookups. |
| **Supplier** | Required `user` and trimmed `name`. Optional trimmed `phone` and `email`. `leadTimeDays` is finite, at least 1, and defaults to 3. | References `User` and is indexed by `user`. Linked SKUs are derived from `Item.supplier`. |

[User](CE2/models/User.js) · [Item](CE2/models/Item.js) · [Sale](CE2/models/Sale.js) · [Shipment](CE2/models/Shipment.js) · [Supplier](CE2/models/Supplier.js)

## REST API Reference

Use `Content-Type: application/json` when sending a JSON body. Routes that require authentication expect `Authorization: Bearer <JWT>`. A missing or invalid token returns HTTP 401. Path parameters named `:id` refer to document IDs.

### Service status

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/` | No | Returns the plain-text API status. |
| GET | `/api/health` | No | Returns HTTP 200 with `{"status":"ok"}` while MongoDB is connected and HTTP 503 with `{"status":"unavailable"}` after a disconnect. |

### Authentication · `/api/auth`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | No | Requires a name, a valid email, and a password of at least eight characters and at most 72 UTF-8 bytes. Accepts an optional `businessName`. Returns HTTP 201 with `{ _id, name, email, businessName, token }` or HTTP 400 for invalid input or an existing account. |
| POST | `/api/auth/login` | No | Accepts `email` and `password`. Returns the same session fields, with `businessName` present when saved, or HTTP 401 for invalid credentials. |

Registration and login share a limit of 40 requests per client IP per 15 minutes per API process. The API returns HTTP 429 when the limit is reached.

### Items · `/api/items`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/api/items` | Yes | Lists owned items newest first. Populates `supplier` with `_id`, `name`, `leadTimeDays`, `phone`, and `email` when linked. |
| GET | `/api/items/:id` | Yes | Returns a single owned item with its supplier ID or null. Returns HTTP 404 when the item is missing from the account. |
| POST | `/api/items` | Yes | Creates an item. Requires `name` and `sku`. Accepts the writable fields below. Returns the item with HTTP 201. |
| PUT | `/api/items/:id` | Yes | Updates supplied writable fields and returns the saved item. A supplied `currentStock` sets the absolute stock level. |
| DELETE | `/api/items/:id` | Yes | Deletes the item and its associated sales and shipments. Returns `{ message, deletedId }`. |

Writable fields are `name`, `sku`, `currentStock`, `leadTimeDays`, `safetyStock`, `reorderQty`, `unitPrice`, `unitProfit`, `expiryDate`, and `supplier`. Numeric fields must be finite and nonnegative. Send expiry as `YYYY-MM-DD` or `null`. Pass an owned supplier ID to link it, or `null` or an empty string to clear the link. Omitting `supplier` on update preserves the link. Duplicate SKUs within the same account return HTTP 400. [Item controller](CE2/controllers/itemController.js)

### Sales · `/api/sales`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/api/sales` | Yes | Lists sales by descending sale date, then recording time. Populates the owned item's `name`, `sku`, `currentStock`, `unitPrice`, and `unitProfit` when available. |
| POST | `/api/sales` | Yes | Logs a sale and decrements stock in one transaction. Accepts `itemId` (or `item`), a positive integer `quantitySold` (or `quantity`), a valid `date` in `YYYY-MM-DD` format, and optional `timeZone` for the future-date check. Returns HTTP 201 with `{ sale, remainingStock }`, HTTP 400 for invalid input or insufficient stock, or HTTP 404 for a missing owned item. |

### Shipments · `/api/shipments`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/api/shipments` | Yes | Lists shipments newest first with the linked item's `name`, `sku`, and `currentStock` when available. |
| POST | `/api/shipments` | Yes | Creates an in-transit shipment with `itemId` (or `item`), a positive integer `quantity`, and a valid `expectedDate` in `YYYY-MM-DD` format. Accepts an optional owned `supplier` ID, custom `supplierName` for direct orders, and `shipmentCode`. Returns the shipment with HTTP 201. |
| PATCH | `/api/shipments/:id/receive` | Yes | Marks an in-transit shipment received, sets `receivedAt`, and increments stock in a transaction. Returns `{ shipment, updatedItem }`, HTTP 404 for a missing owned shipment or item, or HTTP 400 for an invalid ID or a shipment already resolved. |
| PATCH | `/api/shipments/:id/not-received` | Yes | Moves an in-transit shipment to `not_received` with no stock adjustment. Returns `{ shipment }`, HTTP 400 for an invalid ID or resolved shipment, or HTTP 404 for a missing owned shipment. |

### Suppliers · `/api/suppliers`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/api/suppliers` | Yes | Lists suppliers by name with `linkedItems` containing `{ _id, name, sku }` entries sorted by SKU. |
| POST | `/api/suppliers` | Yes | Requires `name`. Accepts `phone`, `email`, `leadTimeDays`, and `linkedItemIds` (an array of item IDs). Returns the supplier with HTTP 201. |
| PUT | `/api/suppliers/:id` | Yes | Updates the supplied vendor fields. Omit `linkedItemIds` to keep existing links, supply an array to replace them, or send `[]` to clear them. Returns the saved supplier. |
| DELETE | `/api/suppliers/:id` | Yes | Deletes the supplier and unlinks its items in a transaction. Returns `{ message, deletedId }`. |

Supplier writes return HTTP 400 for invalid input and HTTP 404 for missing owned suppliers or linked items. A write with any missing linked item rolls back the supplier and item changes. [Supplier controller](CE2/controllers/supplierController.js)

### Dashboard · `/api/dashboard`

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| GET | `/api/dashboard/summary` | Yes | Accepts `range=7d` (default) or `range=30d`, optional `today=YYYY-MM-DD`, and optional `timeZone` (an IANA time zone such as `Asia/Kolkata`). The API uses the current day in that time zone if `today` is missing or invalid and defaults to the server's time zone. Returns `kpis`, `stockMovement`, `inventoryHealth`, `dailyActions`, and `sidebarCounts`. An unsupported range returns HTTP 400. |

Reports are computed in the browser from the items, sales, and shipments API responses. [Report calculations](FE/src/pages/reportData.js)

## Local Development Setup

Use Node.js 22 or newer with npm and a reachable MongoDB replica set or sharded cluster. Sale logging, item deletion, shipment creation and receipt, and supplier linking use transactions.

1. From the repository root, open the API directory and install its dependencies.

   ```sh
   cd CE2
   npm ci
   ```

2. Create `CE2/.env` and supply your MongoDB URI and a private JWT signing secret. Keep environment files with secrets out of Git. [Backend template](CE2/.env.example)

   ```dotenv
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/stockwise?replicaSet=rs0
   JWT_SECRET=replace_with_a_long_random_secret
   CLIENT_URL=http://localhost:5173
   ```

   The example assumes a local replica set named `rs0`. The API checks `MONGO_URI` and `JWT_SECRET` and initializes MongoDB before listening on `PORT`, which defaults to 5000. `CLIENT_URL` accepts a comma-separated list of additional exact frontend origins. The API allows the published StockWise frontend, originless clients such as curl, and local HTTP loopback origins in development.

3. In a second terminal, open the frontend directory from the repository root and install its dependencies.

   ```sh
   cd FE
   npm ci
   ```

4. Create `FE/.env.local`. Set the API origin without an `/api` suffix. With no override, the frontend defaults to `https://stockwise-133m.onrender.com`. [Frontend template](FE/.env.example)

   ```dotenv
   VITE_API_URL=http://localhost:5000
   ```

5. Run the development script in each terminal.

   ```sh
   npm run dev
   ```

6. Open `http://localhost:5173/` or use the URL Vite prints. The landing page is available at the site root. The API status is available at `http://localhost:5000/api/health`, and the API startup log shows the MongoDB connection result.

Use `npm start` in `CE2/` to run the API without nodemon. In `FE/`, run `npm run build` to build the frontend and `npm run preview` to preview the output. On Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks npm's script shim. [Database connector](CE2/config/db.js)

## Deployment Notes

**Render API.** Create a Node web service with `CE2` as its root directory. Use `npm ci` as the build command and `npm start` as the start command. Set `MONGO_URI`, `JWT_SECRET`, and `NODE_ENV=production` in Render. Add each custom or preview frontend origin to `CLIENT_URL`. Render can supply `PORT`, and `/api/health` can be used as the health check path. For client-IP rate limiting, the API trusts one proxy hop on Render and zero elsewhere. Set `TRUST_PROXY_HOPS` if your deployment has a different fixed number of trusted hops. [API entry point](CE2/server.js)

**Vercel frontend.** Set the root directory to `FE`. Use `npm run build` as the build command and `dist` as the output directory. Set `VITE_API_URL` to the Render API origin before building. [Frontend Vercel config](FE/vercel.json)

Vercel rewrites direct page requests to `/index.html` for React Router. Vite's SPA fallback does the same in development and preview. The router accepts `/landing-page/` and `/signup/` bookmarks and forwards the former dashboard query links to `/shipments` and `/settings`. [Vite configuration](FE/vite.config.mjs) · [Application routes](FE/src/App.jsx)

## Team / Contributors

- Saajan Singh
- Sachman
- Abhishek
