# StockWise Project Documentation

## 1. Project Overview

StockWise helps small businesses decide when to reorder inventory. An operator records each item's stock, supplier lead time, and safety stock, then logs sales as they happen. The dashboard uses recent sales to estimate daily demand, calculate a reorder point, and show which items need attention. The goal is to prevent stockouts and reduce the cash tied up in slow-moving inventory.

The current application includes a public landing page, account registration and login, and an inventory dashboard. Express handles account and inventory requests, MongoDB stores account, item, and sale records, and the browser calculates stock status. The README captures the earlier browser-only phase and its proposed roadmap. This document uses the current source for implementation and setup details. [README](README.md) · [API entry point](backend/server.js) · [Forecast module](frontend/dashboard/js/forecast.js)

## 2. Tech Stack & Dependencies

| Area | Technology | Use in the project |
| --- | --- | --- |
| Frontend | HTML5, CSS, vanilla JavaScript | Four static pages with page-specific styles, CSS custom properties, responsive layouts, and classic scripts. Browser DOM APIs handle forms and rendering. Fetch sends JSON API requests, Web Storage holds session and cached data, and Intersection Observer animates the sample stock bars. There is no frontend build step. |
| Frontend | Google Fonts and Material Symbols Outlined | Inter for body text, Space Grotesk for headings, JetBrains Mono for data, and Material Symbols for icons. The pages fetch the fonts and icons externally. |
| Frontend prototypes | Tailwind CSS CDN with Forms and Container Queries plugins | Styles the six standalone HTML mockups in `BEE Project/`. The application pages use their own CSS files. |
| Backend | Node.js, CommonJS, Express `^4.21.2` | API server, JSON request parsing, route composition, and middleware. |
| Backend | cors `^2.8.5`, dotenv `^16.4.7` | Cross-origin browser requests and loading the API's environment variables. |
| Backend | bcryptjs `^2.4.3`, jsonwebtoken `^9.0.2` | Password hashing and comparison, and signing and verifying JWTs. |
| Database | MongoDB, Mongoose `^8.9.2` | Persistent documents, schema validation, references, indexes, and queries. The connection code accepts a MongoDB URI and includes an Atlas SRV DNS workaround. |
| AI / integrations | StockWise HTTP API, Google Fonts | The browser calls the project's own API and loads the font/icon stylesheets. Forecasting is arithmetic in JavaScript. Google login appears in the UI as a placeholder. |
| DevOps / tools | npm, nodemon `^3.1.9` | npm installs backend dependencies and runs scripts. nodemon restarts the API during development. |
| DevOps / tools | Vercel, Render | Vercel configuration describes static page routing. The browser configuration targets a public Render API URL. |
| DevOps / tools | Python 3, Node built-ins, browser DevTools | Python's `http.server` can serve the static frontend locally. The standalone logic script uses Node's `fs`, `path`, and `vm`. The browser storage test reports to the DevTools console. |

[Root package](package.json) · [Backend package](backend/package.json) · [DB connector](backend/config/db.js) · [API URL](frontend/reorder-tool/js/config.js) · [Landing HTML](frontend/landing-page/index.html) · [Prototype HTML](BEE%20Project/landing%20page/code.html) · [Logic script](frontend/reorder-tool/tests/test-logic.js)

## 3. Project Structure

```text
.
├── README.md                         Earlier phase description and roadmap
├── PROJECT_DOCUMENTATION.md         Current implementation and setup reference
├── index.html                        Redirects to frontend/landing-page/ on a plain file server
├── package.json                      Root start/dev wrappers for the backend package
├── vercel.json                       Repository-root static route rewrites
├── .gitignore                        Ignores dependencies, local env files, and editor/log noise
├── backend/
│   ├── .env.example                  Backend environment variable template
│   ├── package.json                  Backend dependencies and run scripts
│   ├── server.js                     API setup, CORS, health route, routing, and listener
│   ├── config/db.js                  MongoDB connection and SRV DNS handling
│   ├── routes/                       authRoutes.js, itemRoutes.js, saleRoutes.js
│   ├── controllers/                  Account, inventory, and sale request handlers
│   ├── middleware/
│   │   ├── auth.js                   Bearer-token verification and user lookup
│   │   └── errorHandler.js           Last-registered Express error formatter
│   └── models/                       User.js, Item.js, Sale.js
├── frontend/
│   ├── landing-page/                 Public marketing page, CSS, and interactions
│   ├── login/                        Email/password form, CSS, and API integration
│   ├── signup/                       Registration form, CSS, and API integration
│   ├── dashboard/
│   │   ├── index.html               Inventory view and item/sale forms
│   │   ├── css/dashboard.css        Layout, state, gauges, and dialog styling
│   │   └── js/
│   │       ├── dashboard.js         Session checks, rendering, and event handlers
│   │       ├── forecast.js          Demand, reorder point, and stock status functions
│   │       ├── items.js             Item-form validation and create call
│   │       └── sales.js             Sale-form validation and log call
│   ├── reorder-tool/
│   │   ├── js/config.js             Shared browser API base URL
│   │   ├── js/storage.js            API calls, record normalization, and local cache
│   │   └── tests/
│   │       ├── test-runner.html     Browser console test harness
│   │       ├── storage.test.js      Standalone storage assertions
│   │       └── test-logic.js        Node VM exercise for inventory, sales, and forecast
│   ├── assets/                       Logo SVG and PNG variants
│   ├── color_extractor.html           Standalone canvas pixel-to-hex utility
│   └── vercel.json                   Frontend-root redirect to /landing-page/
└── BEE Project/
    ├── landing page/                 Landing-page mockup
    ├── login page/                   Login mockup
    ├── signup page/                  Signup mockup
    ├── main page/                    Dashboard mockup
    ├── new item/                     Add Item modal mockup
    └── log sale/                     Log Sale modal mockup
```

Each mockup folder contains `code.html`, a copy of the Warehouse Logistics `DESIGN.md`, and a `screen.png` reference. The empty workspace file `test.md` has no application role. [Design specification](BEE%20Project/landing%20page/DESIGN.md)

## 4. Architecture & Workflow

```mermaid
flowchart LR
    Pages["Static StockWise pages"] -->|"JSON requests"| API["Express API"]
    API -->|"Mongoose queries and writes"| DB[("MongoDB")]
    API -->|"JWT, items, and sales"| Pages
    Pages <-->|"Session and cached records"| Cache["Browser localStorage"]
    Cache -->|"Items and sales grouped by item"| Forecast["Browser forecast"]
    Forecast -->|"Average demand, reorder point, status"| Pages
```

1. **Account session.** Signup and login call the public auth API. Express creates or verifies the account and returns a 30-day JWT containing the user ID. The browser stores the token and display labels in `localStorage`, then redirects to `/dashboard/`. Each protected request sends `Authorization: Bearer <token>`. The middleware verifies the token, fetches the user without their password, and attaches the user to the request. Inventory and sales queries use that user's ID.
2. **Initial dashboard load.** A token or both legacy display labels let the dashboard display its content. It renders the local cache immediately. With a token it then fetches items and sales in parallel, replaces each cached array as its request completes, and renders again when both finish. An initial sync returning HTTP 401 clears the token and redirects to login. Other sync errors are logged to the console. Normal logout clears the token, both display labels, and both cached arrays before returning to login.
3. **Inventory changes.** `Items.createItem()` validates the Add Item form and passes it to `Storage.addItem()`. With a token, the helper posts to the API and puts the returned item into the cache. The dashboard renders again after the write succeeds.
4. **Sales and forecasts.** `Sales.logSale()` validates the sale and passes it to `Storage.addSale()`. Express checks item ownership, decreases its stock with a floor of zero, then records the sale. The browser updates the sales cache and uses `remainingStock` to update the item's cached stock. The dashboard recomputes demand and stock status from the cached history.
5. **Browser storage compatibility.** Without a token, the item and sale helpers can write to browser arrays and generate local IDs. This is the tokenless branch. Authenticated write failures surface in the forms, and the code has no queue or reconciliation for local records.

[Auth controller](backend/controllers/authController.js) · [Auth middleware](backend/middleware/auth.js) · [Dashboard](frontend/dashboard/js/dashboard.js) · [Browser storage](frontend/reorder-tool/js/storage.js) · [Sale controller](backend/controllers/saleController.js)

## 5. What Has Been Built Till Now

### Landing, registration, and login

| Page | Implemented behavior |
| --- | --- |
| Landing | Static inventory preview, feature and workflow sections, testimonial, Free and Pro cards, and FAQ. JavaScript handles responsive navigation, smooth section scrolling, active links, FAQ tabs, and inventory preview animations. Both plan buttons and the signup calls to action lead to the same signup form. |
| Signup | Collects full name, work email, business name, role, and password. The form checks required fields, name length, email shape, and an eight-character password minimum. It has a password meter and visibility toggle, field feedback, a business-name tooltip, and success/error toasts. It posts name, email, and password to the API, saves the business label locally, and links an existing-email user to login with the email prefilled. |
| Login | Validates work email and password, supports password visibility and email prefilling, displays request state and errors, and posts credentials to the API. On success it saves the token and owner name and uses a local warehouse label if one is absent. |

[Landing](frontend/landing-page/js/landing.js) · [Signup](frontend/signup/js/signup.js) · [Login](frontend/login/js/login.js)

### Inventory dashboard and forms

- The dashboard shows the operator and business labels, a no-session panel, and a logout link. Its stat tiles count all items, items classified as Reorder, and items classified as Critical. The inventory table shows name, SKU, stock, average demand, reorder point, a stock-position gauge, and a status badge. An empty-state button opens the Add Item form.
- **Add Item** accepts item name, SKU, starting stock, lead time, safety stock, and optional reorder quantity. The client checks the required text and numeric fields. The backend applies owner-scoped SKU uniqueness and numeric minimums.
- **Log Sale** loads the item's name and SKU into a selector and defaults the date to today in the browser's timezone. The client checks item selection, positive quantity, date shape, and whether the date is in the future. Both forms display request errors and support dismissal by the close button, backdrop click, or Escape.
- The API also supports reading individual items, updating items, and deleting items with their sales. Sales retrieval supplies history for the forecast. The current dashboard exposes adding items and logging sales as its write actions.

[Dashboard markup](frontend/dashboard/index.html) · [Rendering and forms](frontend/dashboard/js/dashboard.js) · [Items](frontend/dashboard/js/items.js) · [Sales](frontend/dashboard/js/sales.js)

### Demand forecasting

| Step | Rule |
| --- | --- |
| Minimum history | Fewer than three total sale records for an item yields **Insufficient Data**, with dashes for demand, reorder point, and gauge. Multiple records on the same day count separately. |
| Moving average | Sum quantity sold from the start of the date 13 days ago through today, using browser-local calendar dates, and divide by 14. Days with zero sales remain in the denominator. |
| Reorder point (ROP) | `average daily demand × lead time in days + safety stock`. Safety stock comes from the item. |
| Stock status | **Critical** when stock is at or below half the ROP. **Reorder** when stock is above half the ROP and at or below the ROP. **Healthy** when stock is above the ROP. |
| Display | Average demand is shown to one decimal place and ROP is rounded for display. Status uses the unrounded ROP. The gauge scales to the item using the maximum of current stock, twice the ROP, three times safety stock, and 1. |

For example, 28 units sold in the 14-day window across at least three records gives an average of 2 units/day. With seven days of lead time and five units of safety stock, the ROP is 19. Stock of 9 is Critical, 19 is Reorder, and 20 is Healthy. `reorderQty` is stored separately and does not participate in this calculation. [Forecast functions](frontend/dashboard/js/forecast.js) · [Dashboard calculations and display](frontend/dashboard/js/dashboard.js)

### Supporting tools and design references

- `BEE Project/` contains the six Reorder Tracker HTML mockups and their design references. The Warehouse Logistics specification defines the navy/paper/amber palette, status colors, sharp borders, layout grid, and typography. The mockup login and signup pages include password visibility toggles. The signup mockup also contains an unused team-size helper. [Design specification](BEE%20Project/landing%20page/DESIGN.md) · [Signup mockup](BEE%20Project/signup%20page/code.html)
- The application pages reference `logo-icon.png`. The assets folder also contains `logo.png` and an SVG wordmark. `color_extractor.html` uses canvas to display the RGB hex value of pixel `(10, 10)` in an image. Its source points to a developer-local file outside the repository. [SVG wordmark](frontend/assets/logo.svg) · [Color extractor](frontend/color_extractor.html)
- The standalone Node script is intended to exercise item creation, sale logging, and forecast calculations with mocked browser storage. The HTML test runner loads `storage.js` and runs console assertions for item, sale, and compatibility-user helpers. Both test paths have current issues described in section 9. [Node logic script](frontend/reorder-tool/tests/test-logic.js) · [Browser runner](frontend/reorder-tool/tests/test-runner.html) · [Storage tests](frontend/reorder-tool/tests/storage.test.js)

## 6. API Endpoints / Routes

Express parses JSON. Protected routes expect `Authorization: Bearer <JWT>` and return 401 when the token is missing or rejected, or the token's user no longer exists. Items and sales are scoped to the authenticated user.

| Method | Path | Auth | Request and response |
| --- | --- | --- | --- |
| GET | `/` | Public | Returns a plain-text API status message mentioning Render. |
| GET | `/api/health` | Public | Returns HTTP 200 and `{"status":"ok"}`. The handler checks only HTTP availability. |
| POST | `/api/auth/register` | Public | JSON `name`, `email`, `password`. Creates an account and returns HTTP 201 with `_id`, `name`, `email`, `token`. An existing email returns 400. |
| POST | `/api/auth/login` | Public | JSON `email`, `password`. Returns HTTP 200 with the same account/session fields. Invalid credentials return 401. |
| GET | `/api/items` | Bearer | Lists the caller's items in descending creation order. |
| POST | `/api/items` | Bearer | JSON `name`, `sku`, `currentStock`, `leadTimeDays`, `safetyStock`, `reorderQty`. The controller requires `name` and `sku` and defaults omitted numeric fields to zero. Returns the created item with HTTP 201. |
| GET | `/api/items/:id` | Bearer | Returns one owned item, or 404 for a valid ID with no owned match. |
| PUT | `/api/items/:id` | Bearer | Applies supplied item fields and returns the saved item. A duplicate SKU found by the controller returns 400. |
| DELETE | `/api/items/:id` | Bearer | Deletes an owned item, then deletes that user's sales for it. Returns a confirmation message or 404 when there is no owned match. |
| GET | `/api/sales` | Bearer | Lists the caller's sales by descending sale date, then descending creation time. Populates the item reference with its name, SKU, and current stock. |
| POST | `/api/sales` | Bearer | JSON `itemId` or `item`, `quantitySold` or `quantity`, and `date` in `YYYY-MM-DD` format. Decrements an owned item's stock and returns HTTP 201 with `sale` and `remainingStock`. |

Controllers return their own JSON errors, including `message` and, in many 500 responses, `error`. The final Express error middleware formats errors that reach it, defaults an unchanged 200 status to 500, and sets its `stack` field to `null` under `NODE_ENV=production`. [Route mounts](backend/server.js) · [Auth routes](backend/routes/authRoutes.js) · [Item routes](backend/routes/itemRoutes.js) · [Sale routes](backend/routes/saleRoutes.js) · [Error middleware](backend/middleware/errorHandler.js)

## 7. Database Models / Schemas

Mongoose adds an ObjectId `_id` and `createdAt`/`updatedAt` timestamps to each model.

| Model / collection | Fields and constraints | Relationships and indexes |
| --- | --- | --- |
| `User` / `users` | `name`, `email`, `password` are required strings. Email is trimmed and lowercased. A pre-save hook hashes a new or changed password with bcrypt using 10 salt rounds. `matchPassword()` compares a candidate with the hash. | Unique email. Items and sales each reference the owning user. |
| `Item` / `items` | Required `user`, `name`, and `sku`. Name and SKU are trimmed. `currentStock`, `leadTimeDays`, and `safetyStock` are required numbers with minimum 0 and default 0. `reorderQty` is optional, with minimum and default 0. | `user` references `User`. Unique compound index on `{ user: 1, sku: 1 }`. |
| `Sale` / `sales` | Required `user`, `item`, `quantitySold`, and `date`. Quantity is a number with minimum 1. Date is a string validated for the `YYYY-MM-DD` shape. | `user` references `User`. `item` references `Item`. Compound index on `{ user: 1, date: -1 }`. |

Each sale belongs to one user and one item. An item can have many sales. The item controller explicitly removes the associated sales during item deletion. [User model](backend/models/User.js) · [Item model](backend/models/Item.js) · [Sale model](backend/models/Sale.js) · [Item controller](backend/controllers/itemController.js)

### Browser storage

| Key | Data and use |
| --- | --- |
| `token` | JWT used for authenticated API requests. |
| `loggedInOwnerName`, `loggedInBusinessName` | Dashboard display labels and legacy session indicators. |
| `inventory_items` | Item array with IDs, name, SKU, quantities, lead time, safety stock, and creation time. |
| `sales_log` | Sale array with IDs, item IDs or references, quantity, and sale date. |
| `registered_users` | Retained compatibility helpers for browser-only account records. Current signup and login call Express directly. |

The browser cache is scoped to the web origin and uses the same keys for all sessions on that origin. The storage module normalizes MongoDB `_id` and legacy `id` fields, resolves populated item references to an item ID, and treats unreadable or non-array cache entries as empty arrays. [Browser storage](frontend/reorder-tool/js/storage.js)

## 8. Environment Variables & Setup

The API uses `backend/.env` in local development. The table lists keys and their purpose. Supply credentials from your own environment.

| Key | Requirement | Purpose |
| --- | --- | --- |
| `MONGO_URI` | Required at startup | Connection URI for a reachable MongoDB instance or Atlas cluster. The backend exits if the variable is missing or the connection fails. |
| `JWT_SECRET` | Required for authentication | Signs and verifies the API's JWTs. |
| `PORT` | Optional, defaults to `5000` | Express listener port. |
| `CLIENT_URL` | Optional | Comma-separated allowed browser origins for CORS. |
| `NODE_ENV` | Optional, read by source | Setting it to `production` suppresses the stack in responses from the final error middleware. This key is additional to those in the env template. |

CORS allows HTTP origins on `localhost` or `127.0.0.1` on any port, configured `CLIENT_URL` origins, origins ending in `.vercel.app`, and requests without an Origin header. The middleware enables credentials. The MongoDB connector attempts to use Google and Cloudflare DNS servers for the SRV workaround and continues with the existing resolver settings if that call throws. [Environment template](backend/.env.example) · [Server configuration](backend/server.js) · [DB configuration](backend/config/db.js)

### Run the full stack locally

Use Node.js with npm, a reachable MongoDB instance, and Python 3 for the static server command. Run these commands in PowerShell from the repository root.

```powershell
npm --prefix backend ci
if (-not (Test-Path -LiteralPath backend/.env)) {
    Copy-Item -LiteralPath backend/.env.example -Destination backend/.env
}
```

Set `MONGO_URI` and `JWT_SECRET` in `backend/.env`. Use the default port for the commands below or adjust the URLs to match `PORT`. Start the API from the root with `npm run dev` for nodemon or `npm start` for the plain Node process.

```powershell
npm run dev
```

For a local full-stack session, set the `API_BASE_URL` constant in `frontend/reorder-tool/js/config.js` to `http://localhost:5000`. The checked-in default is `https://stockwise-133m.onrender.com`, and the pages use it until the constant is changed. The frontend serves this JavaScript directly.

In a second terminal, run the static server from the repository root.

```powershell
python -m http.server 8080 --directory frontend
```

Open `http://localhost:8080/landing-page/` and follow signup or login to the dashboard. The frontend web root makes `/login/`, `/signup/`, `/dashboard/`, `/landing-page/`, and the shared assets resolve correctly under Python. Request `http://localhost:5000/api/health` to check the API listener. Express starts listening while the MongoDB connection is in progress, so the health response verifies HTTP availability only. [Root npm scripts](package.json) · [Backend npm scripts](backend/package.json) · [Browser API config](frontend/reorder-tool/js/config.js) · [Server entry point](backend/server.js)

### Deployment configuration

- The repository-root `vercel.json` enables clean URLs and trailing slashes and rewrites `/`, `/login`, `/signup`, and `/dashboard` to the corresponding HTML files under `frontend/`. The separate `frontend/vercel.json` enables clean URLs and trailing slashes and permanently redirects its own `/` to `/landing-page/`. The frontend-root layout directly matches the page links and asset URLs. The root rewrite rules cover the four page URLs and leave asset paths such as `/login/css/login.css` without a matching rewrite. [Root Vercel configuration](vercel.json) · [Frontend Vercel configuration](frontend/vercel.json) · [Login asset references](frontend/login/index.html)
- The Render hostname is in the browser config, the backend defines a Render root response, and the API uses the environment's `PORT` when provided. Render service settings are outside the repository. The README lists `stockwise-nine-eta.vercel.app` as its live demo. These are repository references, and the deployed services were outside this verification. [API config](frontend/reorder-tool/js/config.js) · [Server entry point](backend/server.js) · [README](README.md)

## 9. Current Progress & Pending Work

The source connects account registration, login, inventory creation, sale logging, and browser forecasting through the dashboard. The remaining work below comes from existing placeholders, behavior in the source, or the README roadmap.

| Area | Current gap |
| --- | --- |
| Login and account settings | The Google button displays a placeholder message. The remember-device checkbox is read on submit and has no effect on the request or storage behavior. Signup requires a role selection, but the role is sent nowhere. The business name is a local display label and has no database field. |
| Dashboard navigation | Inventory, Shipments, and Reports are placeholder sidebar links. Dedicated pages, a sales-history view, and item edit/delete controls are pending UI work. |
| Marketing and roadmap | The pricing cards and FAQ describe plan features, CSV import, email/SMS alerts, and webhooks. These remain site copy in the current repository. The Privacy, Terms, and Contact footer links are placeholders. Safety stock is manually entered and reorder quantity is saved for potential later use in a purchase-order workflow. |
| Forecast sorting | The status map gives Critical rank `0`, which the comparator's fallback changes to `9`. The displayed order is Reorder, Insufficient Data, Healthy, then Critical. The sort comment describes Critical first. |
| Sale validation and write consistency | The API checks quantity for positivity and date for its string shape. It can record sales above available stock while clamping stock to zero. The stock save and sale insert are separate writes. A sale insert that fails validation can leave the earlier stock change in place. Item deletion and sales cleanup are also separate writes. |
| Cache and session behavior | Cached item and sale arrays share origin-wide keys and can render before the current account's fetches complete. Normal logout clears them, while the initial 401 path removes only the token. The compatibility item-update helper changes only cached data. Its delete helper attempts a remote deletion when signed in and removes the cached item regardless of the HTTP response. |
| Automated checks | The standalone Node logic script currently stops with `ENOENT` because its hard-coded path omits `frontend/`. It and the browser test also treat async calls as synchronous. The browser test clears the real item and sale keys on its origin, so use an isolated origin or profile if inspecting it. Neither npm package exposes a test command. |
| Repository guidance | The README still describes local-only authentication and storage and proposes PostgreSQL. Use the current MongoDB and JWT implementation above for setup and API behavior. The error middleware's placeholder comment also predates its current formatter. |

[Signup logic](frontend/signup/js/signup.js) · [Login logic](frontend/login/js/login.js) · [Dashboard](frontend/dashboard/js/dashboard.js) · [Landing copy and FAQ](frontend/landing-page/index.html) · [FAQ logic](frontend/landing-page/js/landing.js) · [Sale writes](backend/controllers/saleController.js) · [Item writes](backend/controllers/itemController.js) · [Cache behavior](frontend/reorder-tool/js/storage.js) · [Node test](frontend/reorder-tool/tests/test-logic.js) · [Browser test](frontend/reorder-tool/tests/storage.test.js) · [README](README.md)

### Verification and scan scope

The review covered application HTML, CSS, JavaScript, backend configuration, route and model code, npm manifests, Vercel configuration, prototype HTML and design specifications, test sources, and the text SVG asset. All 24 standalone JavaScript files passed `node --check`. A storage and forecast smoke check passed with mocked browser storage. The existing Node logic script reproduced the path error, and the browser test script reproduced the async mismatch in a simulated storage environment. The review did not exercise a live MongoDB instance, deployed endpoint, or browser session.

Dependency and repository metadata directories (`backend/node_modules/`, `.git/`), the backend npm lockfile, and binary PNGs were excluded from content review. The local env file and its template were inspected for key names only. The scan also excluded common generated directories such as `dist/`, `build/`, `.next/`, `__pycache__/`, and `.venv/`.
