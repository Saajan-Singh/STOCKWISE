# StockWise Project Documentation

## 1. Project Overview

StockWise helps small businesses decide when to reorder inventory. An operator records each item's stock, supplier lead time, and safety stock, then logs sales as they happen. StockWise uses recent sales to estimate daily demand, calculate a reorder point, and show which items need attention. The goal is to prevent stockouts and reduce the cash tied up in slow-moving inventory.

As of December 3, 2026, the application has account registration and login, an API-backed dashboard, dedicated Inventory and Sales views, and a Shipments view. An operator can add an item, log a sale, create a shipment from Inventory, and mark it received to increase stock. Express handles these operations and MongoDB persists the records. [Frontend entry point](frontend/src/main.jsx) · [API entry point](backend/server.js)

## 2. Tech Stack & Dependencies

| Area | Technology | Use in the project |
| --- | --- | --- |
| Frontend | React, React Router, Recharts | Renders the dashboard, sidebar, Inventory, Sales, and Shipments. Recharts plots stock movement. |
| Frontend | HTML, CSS, vanilla JavaScript | Serves the landing, login, and signup pages. The dashboard shell and its shared Add Item and Log Sale forms also use plain HTML and JavaScript. |
| Frontend build | Vite, npm | Runs the local frontend, bundles the React app, and copies the static pages and assets into the deployment output. |
| Backend | Node.js, CommonJS, Express, cors, dotenv, nodemon | Serves the JSON API, handles cross-origin requests, loads configuration, and supports development reloads. |
| Authentication | bcryptjs, jsonwebtoken | Hashes passwords and issues and verifies JWTs. |
| Database | MongoDB, Mongoose | Stores users, items, sales, and shipments with schema validation, references, and indexes. |
| Deployment | Vercel and Render | The checked-in Vercel configuration builds and serves the frontend. The browser defaults to the configured Render API hostname. |

[Root package](package.json) · [Frontend package](frontend/package.json) · [Backend package](backend/package.json) · [Vite configuration](frontend/vite.config.mjs)

## 3. Project Structure

```text
.
├── PROJECT_DOCUMENTATION.md
├── README.md                       Earlier project overview and roadmap
├── index.html                      Repository-root redirect to frontend/landing-page/
├── package.json                    API, frontend, and build script entry points
├── vercel.json                     Repository-root frontend build and routing
├── backend/
│   ├── .env.example                API configuration template
│   ├── server.js                   Express setup, route mounts, and HTTP listener
│   ├── config/db.js                MongoDB connection
│   ├── routes/                     Auth, items, sales, shipments, and dashboard
│   ├── controllers/                Request handlers and dashboard aggregation
│   ├── middleware/                 JWT authentication and error formatting
│   └── models/                     User, Item, Sale, and Shipment
├── frontend/
│   ├── .env.example                API URL override template
│   ├── vite.config.mjs             Frontend build and local routing
│   ├── vercel.json                 Configuration for deploying with frontend as the root
│   ├── landing-page/, login/, signup/
│   ├── dashboard/                  Shared HTML shell, global styles, and form scripts
│   ├── src/
│   │   ├── main.jsx                React mounting and browser routes
│   │   ├── Dashboard.jsx           Overview panels and daily actions
│   │   ├── Inventory.jsx           Stock status, orders, and item removal
│   │   ├── pages/                 Sales.jsx and Shipments.jsx
│   │   ├── components/            Sidebar and reusable dashboard components
│   │   └── services/              Authenticated requests and data refresh hooks
│   ├── reorder-tool/               Shared API config, browser cache, and older test scripts
│   ├── assets/                     StockWise logo variants
│   └── color_extractor.html         Standalone canvas color utility
└── BEE Project/                    Six design mockups with HTML, specifications, and screenshots
```

[BEE design specification](BEE%20Project/landing%20page/DESIGN.md) · [Frontend entry point](frontend/src/main.jsx)

## 4. Architecture & Workflow

```mermaid
flowchart LR
    Static["Landing, login, and signup pages"] -->|"Signup and login"| API["Express API"]
    Static -->|"JWT and display labels"| Cache["Browser localStorage"]
    Cache -->|"Session and cached item picker"| Shell["Dashboard shell and shared forms"]
    Cache -->|"JWT"| React["React dashboard, Inventory, Sales, and Shipments"]
    Shell -->|"Add items and log sales"| API
    Shell -->|"Notify views after a successful write"| React
    React <-->|"Dashboard data, items, sales, and shipments"| API
    API <-->|"Mongoose queries and writes"| DB[("MongoDB")]
```

1. **Account session.** Signup and login return a JWT that expires after 30 days. The browser stores the token and account display labels, then opens `/dashboard/`. The API verifies each bearer token, loads the user, and scopes protected data to that user. The dashboard shell shows a sign-in prompt when the token is absent. Logout clears the token, labels, and browser caches. A 401 from the React API client also clears those keys and sends the browser to login.
2. **Read data.** The overview loads an API summary. Inventory loads items and sales to calculate stock status for each item. Sales and Shipments load their own lists. The shared Log Sale form uses an item cache that the shell refreshes at startup.
3. **Write and refresh.** The shared forms validate and submit items and sales through `storage.js`. React handles item removal, shipment creation, and shipment status changes. After a successful write, the app emits a browser event to refresh the active views and sidebar counts.
4. **Stock changes.** Logging a sale decrements stock only when enough units are available. An inventory order creates an in-transit shipment. Receiving that shipment increases stock and records the receipt in one database transaction.

[Auth controller](backend/controllers/authController.js) · [Auth middleware](backend/middleware/auth.js) · [Dashboard shell](frontend/dashboard/js/dashboard.js) · [Frontend API client](frontend/src/services/api.js) · [Refresh hook](frontend/src/services/useApiData.js)

## 5. What Has Been Built Till Now

| Page | Implemented behavior |
| --- | --- |
| Landing, login, and signup | The public landing page includes a sample stock preview, pricing cards, and FAQ. The signup form validates its fields and submits the owner's name, email, and password. Login submits email and password and opens the dashboard on success. |
| Dashboard · `/dashboard/` | Shows today's revenue, profit, and units sold, plus the number of reorder and critical items. The stock movement chart has 7-day and 30-day views. The overview also shows inventory health and daily actions for the most urgent reorder, the next upcoming shipment, and items expiring within a week. |
| Inventory · `/inventory` | Lists stock, demand, reorder point, days of stock, and status. Supports search by item name or SKU, status filters, ordering stock, and removing an item with confirmation. Removal also deletes its sales and shipment records. |
| Sales · `/sales` | Shows sale date, recorded time, item name, SKU, units sold, revenue, and profit. Search filters the rows by item name or SKU. The header totals cover all loaded sales. |
| Shipments · `/dashboard/?section=shipments` | Shows shipment code, expected date, item, quantity, supplier, and receipt status. In-transit shipments can be marked Received or Not received. Only the Received action adds stock. |

[Landing page](frontend/landing-page/index.html) · [Signup script](frontend/signup/js/signup.js) · [Login script](frontend/login/js/login.js) · [Dashboard](frontend/src/Dashboard.jsx) · [Inventory](frontend/src/Inventory.jsx) · [Sales](frontend/src/pages/Sales.jsx) · [Shipments](frontend/src/pages/Shipments.jsx)

### Inventory and sale entry

- **Add Item** accepts name, SKU, starting stock, lead time, safety stock, and optional reorder quantity, unit price, profit per unit, and expiry date. SKUs are unique within an account.
- **Log Sale** accepts an item, quantity, and sale date, which defaults to the browser's current date. Successful sales record the item's unit price and profit per unit at the time of entry. For older sales without those values, the dashboard and Sales view use the item's current values when available.
- **Order** on an Inventory row opens a quantity and expected delivery date form. The quantity defaults to the item's configured reorder quantity or 25. The date defaults to today plus lead time. Confirming creates a shipment in MongoDB. **Order today** on the dashboard opens a separate draft in Inventory. Saving that draft stores it in the page's React state for the visit.

[Shared form markup](frontend/dashboard/index.html) · [Sale controller](backend/controllers/saleController.js) · [Sales display](frontend/src/pages/Sales.jsx) · [Inventory order and draft handling](frontend/src/Inventory.jsx)

### Demand forecasting

The dashboard summary and Inventory calculate stock status using the trailing 30 calendar days, including today. The 7-day and 30-day chart toggle controls the displayed stock movement period. [Dashboard calculations](backend/controllers/dashboardController.js) · [Inventory calculations](frontend/src/Inventory.jsx)

| Step | Current rule |
| --- | --- |
| Average daily demand | Units sold during the 30-day window divided by 30. Days with zero sales count in the denominator. |
| Reorder point (ROP) | `average daily demand × supplier lead time in days + safety stock`. Inventory rounds the displayed ROP up. |
| Days of stock | `current stock ÷ average daily demand` when demand is positive. Inventory omits an unbounded estimate when there is stock and zero demand. |
| No Data | No sales recorded through today and zero stock, or both demand and ROP are zero. This check runs first. |
| Critical | Stock is zero, stock is at or below a positive safety-stock threshold, or two days of stock or less remain. |
| Reorder / Healthy | A remaining item is Reorder if stock is at or below ROP, and Healthy otherwise. |
| Dashboard order suggestion | Selects the Critical or Reorder item with the fewest days of stock. Suggested quantity uses the configured reorder quantity or the ROP rounded up. |

With 60 units sold over 30 days, seven days of lead time, and five units of safety stock, demand is 2 units/day and the reorder point is 19. Stock of 5 is Critical, 19 is Reorder, and 20 is Healthy.

The stock movement chart groups sale units by sale date. Its restock series counts in-transit shipments on their creation date and received shipments on their receipt date. The dashboard card labeled “Arriving today” selects the earliest in-transit shipment expected today or later. [Summary controller](backend/controllers/dashboardController.js) · [Daily actions](frontend/src/components/dashboard/DailyActionStrip.jsx)

## 6. API Endpoints / Routes

Express accepts JSON. Protected routes expect `Authorization: Bearer <JWT>` and return 401 when the session fails verification.

| Method | Path | Auth | Request and response |
| --- | --- | --- | --- |
| GET | `/` and `/api/health` | Public | Root returns a plain-text API status. Health returns `{"status":"ok"}` when the HTTP listener responds. |
| POST | `/api/auth/register` | Public | Accepts `name`, `email`, and `password`. Returns HTTP 201 with `_id`, `name`, `email`, and `token`. |
| POST | `/api/auth/login` | Public | Accepts `email` and `password`. Returns the same account and token fields. |
| GET | `/api/items` and `/api/items/:id` | Bearer | Lists owned items newest first or retrieves one owned item. |
| POST | `/api/items` | Bearer | Creates an item from `name`, `sku`, stock and lead-time fields, reorder quantity, price, profit, and optional expiry. See the field names in section 7. Returns HTTP 201. |
| PUT | `/api/items/:id` | Bearer | Applies supplied fields and returns the saved item. A supplied `currentStock` sets its absolute stock level. |
| DELETE | `/api/items/:id` | Bearer | Deletes the item and its associated sales and shipments. Returns `{ message, deletedId }`. |
| GET | `/api/sales` | Bearer | Lists sales by sale date, then creation time, in descending order. Includes the associated item's name, SKU, and current stock when available. |
| POST | `/api/sales` | Bearer | Accepts `itemId` or `item`, `quantitySold` or `quantity`, and `date`. Rejects insufficient stock and returns HTTP 201 with `{ sale, remainingStock }` on success. |
| GET | `/api/shipments` | Bearer | Lists shipments newest first with the associated item's name, SKU, and current stock when available. |
| POST | `/api/shipments` | Bearer | Accepts `itemId` or `item`, `quantity`, `expectedDate`, and optional `supplierName` and `shipmentCode`. Returns a new in-transit shipment with HTTP 201. |
| PATCH | `/api/shipments/:id/receive` | Bearer | Marks an in-transit shipment received and increments item stock in one transaction. Returns `{ shipment, updatedItem }`. |
| PATCH | `/api/shipments/:id/not-received` | Bearer | Marks an in-transit shipment not received. Stock stays at its current level. Returns `{ shipment }`. |
| GET | `/api/dashboard/summary` | Bearer | Accepts `range=7d` (default) or `range=30d`, with optional `today` in `YYYY-MM-DD` format and `timeZone`. Returns `kpis`, `stockMovement`, `inventoryHealth`, `dailyActions`, and `sidebarCounts`. |

[Route mounts](backend/server.js) · [Auth routes](backend/routes/authRoutes.js) · [Item routes](backend/routes/itemRoutes.js) · [Sale routes](backend/routes/saleRoutes.js) · [Shipment routes](backend/routes/shipmentRoutes.js) · [Dashboard routes](backend/routes/dashboardRoutes.js)

## 7. Database Models / Schemas

Mongoose adds an ObjectId `_id` and `createdAt`/`updatedAt` timestamps to each model.

| Model / collection | Fields and constraints | Relationships and indexes |
| --- | --- | --- |
| `User` / `users` | Required `name`, `email`, and `password`. Email is trimmed and lowercased. New or changed passwords are hashed with bcrypt. | Unique email. |
| `Item` / `items` | Required `user`, `name`, and `sku`. `currentStock`, `leadTimeDays`, `safetyStock`, `reorderQty`, `unitPrice`, and `unitProfit` are nonnegative numbers with defaults of zero. `expiryDate` defaults to null. | References the owner. Unique compound index on `user` and `sku`. |
| `Sale` / `sales` | Required `user`, `item`, `quantitySold` of at least 1, and `date` in `YYYY-MM-DD` string format. `unitPriceAtSale` and `unitProfitAtSale` are optional snapshots and default to null. | References the owner and item. Indexed by owner and descending sale date. |
| `Shipment` / `shipments` | Required `user`, `item`, finite `quantity` of at least 1, and a valid `expectedDate` in `YYYY-MM-DD` format. Defaults include a generated `SHP-` code, supplier name `Direct Supplier`, status `in_transit`, and `receivedAt: null`. Other statuses are `received` and `not_received`. | References the owner and item. Indexed by owner, status, and expected date. |

[User model](backend/models/User.js) · [Item model](backend/models/Item.js) · [Sale model](backend/models/Sale.js) · [Shipment model](backend/models/Shipment.js)

### Browser storage

The browser stores `token` and the display labels `loggedInOwnerName`, `loggedInEmail`, and `loggedInBusinessName`. The shared storage helper maintains `inventory_items` and `sales_log` caches for the older form code. The current React views read account data from the API. The helper still contains compatibility functions for the earlier browser-only `registered_users` store. [Storage helper](frontend/reorder-tool/js/storage.js) · [React API client](frontend/src/services/api.js)

## 8. Environment Variables & Setup

| Key | Where | Purpose |
| --- | --- | --- |
| `MONGO_URI` | `backend/.env` | Required. MongoDB connection URI. The API exits if the connection cannot be established. |
| `JWT_SECRET` | `backend/.env` | Required for signing and verifying session tokens. |
| `PORT` | `backend/.env` | API port. Defaults to 5000. |
| `CLIENT_URL` | `backend/.env` | Optional comma-separated browser origins. The API also allows HTTP origins on `localhost` or `127.0.0.1`, Vercel subdomains, and requests without an Origin header. |
| `NODE_ENV` | API environment | Optional. Setting it to `production` suppresses stack traces from the final Express error middleware. |
| `VITE_API_URL` | `frontend/.env.local` or build environment | Optional API base URL override. Vite applies it to the React app and shared page scripts. The default API base URL points to Render. |

[API environment template](backend/.env.example) · [Frontend environment template](frontend/.env.example) · [Server configuration](backend/server.js) · [Vite configuration](frontend/vite.config.mjs)

### Run the full stack locally

Use Node.js 22 or newer, npm, and a reachable MongoDB instance. Use MongoDB Atlas or a local replica set for the shipment receipt flow, which uses a MongoDB transaction.

Run the following in PowerShell from the repository root. The copy commands preserve any existing local configuration.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci

if (-not (Test-Path -LiteralPath backend/.env)) {
    Copy-Item -LiteralPath backend/.env.example -Destination backend/.env
}
if (-not (Test-Path -LiteralPath frontend/.env.local)) {
    Copy-Item -LiteralPath frontend/.env.example -Destination frontend/.env.local
}
```

Set `MONGO_URI` and `JWT_SECRET` in `backend/.env` and make sure `frontend/.env.local` sets `VITE_API_URL=http://localhost:5000`, or use the port configured for the API.

```powershell
npm.cmd run dev
```

In a second terminal, start the frontend.

```powershell
npm.cmd run dev:frontend
```

Open `http://localhost:5173/` or the URL Vite prints. It redirects to the landing page. `http://localhost:5000/api/health` checks the HTTP listener. Check the API startup log for the MongoDB connection result. [Root npm scripts](package.json) · [DB connector](backend/config/db.js) · [Shipment receipt controller](backend/controllers/shipmentController.js)

### Build and deploy

Run `npm.cmd run build` from the root to generate `frontend/dist/`. To serve that build locally, run `npm.cmd --prefix frontend run preview`. Both Vercel configurations deploy the Vite output, redirect `/` to `/landing-page/`, and rewrite direct requests for `/inventory` and `/sales` to the dashboard shell. The root configuration installs dependencies in `frontend/` and serves `frontend/dist/`. The frontend-root configuration serves `dist/`. [Root Vercel configuration](vercel.json) · [Frontend Vercel configuration](frontend/vercel.json) · [Vite configuration](frontend/vite.config.mjs)

## 9. Current Progress & Pending Work

| Area | Remaining work or current limitation |
| --- | --- |
| Inventory editing | The API can update item details and set stock by ID. The app supports adding items through the shared form and ordering and removing items through Inventory. An edit or manual stock adjustment screen is still pending. |
| Purchasing | Confirming an order records an inbound shipment for internal tracking. Supplier records, supplier communication, and saved purchase-order drafts remain pending. The dashboard's order draft lasts for the current Inventory visit. |
| Navigation and accounts | Reports, Suppliers, and Settings display placeholders. Google sign-in and the remember-device option are incomplete. The signup role is a form field only, and the business name is stored in the browser as a display label. |
| Landing page | Pricing cards and the FAQ describe CSV import, email/SMS alerts, and webhooks. These features remain unimplemented. The Privacy, Terms, and Contact links are placeholders. |
| Sales and deletion consistency | The API rejects overselling and atomically decrements stock. The sale insert is a separate write, so an insert failure can leave stock decremented. Item deletion and related-record cleanup also use separate writes. Server-side sale date validation checks the string format only. |
| Automated checks | Neither package defines an npm test script. The older Node logic script uses CommonJS under the frontend's ES-module package and stops before its assertions with `require is not defined`. The older browser storage assertions also assume synchronous helpers. |
| Repository guidance | The README describes the earlier browser-only phase. Use section 8 of this document to run the current stack. |

[Inventory](frontend/src/Inventory.jsx) · [Sidebar](frontend/src/components/Sidebar.jsx) · [Placeholder rendering](frontend/src/main.jsx) · [Landing page](frontend/landing-page/index.html) · [Sale writes](backend/controllers/saleController.js) · [Item deletion](backend/controllers/itemController.js) · [Node logic script](frontend/reorder-tool/tests/test-logic.js) · [Browser storage tests](frontend/reorder-tool/tests/storage.test.js) · [README](README.md)

### Verification and scan scope

The December 3, 2026 source review covered the current frontend entry points, forms, API routes, models, environment templates, and build and deployment settings. All 32 tracked `.js` and `.mjs` files passed `node --check`. The Vite production build passed with a local API URL override. The build output included the landing, login, and signup pages, the compiled dashboard assets, and the overridden browser API configuration. The legacy Node test failed before its assertions. Browser workflows, live MongoDB operations, and deployed services remain unverified by this review.
