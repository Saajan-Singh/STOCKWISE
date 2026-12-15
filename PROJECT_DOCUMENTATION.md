# StockWise Project Documentation

StockWise helps small businesses decide when to reorder inventory. An operator records starting stock, lead time, and safety stock for each SKU, logs sales, and records incoming shipments. StockWise uses recent sales to estimate demand and flag reorder candidates. The supplier directory connects vendors to SKUs, and Reports turns the account’s activity into period summaries, printable reports, and CSV downloads.

The app overview, directory tree, schema and endpoint tables, local setup, and deployment instructions are in the project README. [README](README.md)

## Architecture and Routing

```mermaid
flowchart LR
    Entry["Vite entry and React Router"] --> Public["Landing, login, and registration"]
    Entry --> Workspace["Workspace, sidebar, and shared forms"]
    Public -->|"Register and log in"| API["Express API"]
    Public -->|"JWT and display labels"| Session["Browser sessionStorage or localStorage"]
    Session -->|"Session"| Workspace
    Workspace <-->|"Read and update account data"| API
    API <-->|"Mongoose queries and writes"| DB[("MongoDB")]
```

| Browser entry | Implementation |
| --- | --- |
| `/`, `/landing-page` | React landing page. The trailing-slash URL also works. |
| `/login`, `/register` | React access terminal forms. The former `/signup/` path renders registration. |
| `/dashboard` | React workspace layout and dashboard overview, including the sidebar and action cards. |
| `/inventory`, `/sales`, `/shipments`, `/reports`, `/suppliers` | React Router mounts the matching view inside the workspace. |
| `/settings` | The workspace settings placeholder. |
| `/dashboard/?section=shipments`, `/dashboard/?section=settings` | React Router forwards these bookmarks to the corresponding workspace routes after the session check. |
| `/color-extractor` | React image color utility. |
| `/reorder-tool/tests/test-runner` | React page showing where the original storage checks are archived. |

[React entry point](FE/src/main.jsx) · [Application routes](FE/src/App.jsx) · [Vite configuration](FE/vite.config.mjs) · [Vercel configuration](FE/vercel.json)

- **Session.** Registration and login return a 30-day JWT alongside the account's display data. Login keeps the session in the current tab unless **Remember this device** is checked. React Router sends visitors without a token to login before mounting the workspace. Logout and a 401 for the current bearer token clear that session and open login. Responses tied to an older token leave the current session intact. [Registration](FE/src/pages/Register.jsx) · [Login](FE/src/pages/Login.jsx) · [JWT middleware](CE2/middleware/auth.js) · [React API client](FE/src/services/api.js)
- **Shared forms.** Add Item submits the inventory details and optional supplier through `POST /api/items`. Log Sale reads the React item list and submits the selected item, quantity, and local date through `POST /api/sales`. React views read through `useApiData`, which aborts obsolete requests and retains the last successful data if a refresh fails. [Workspace layout](FE/src/components/WorkspaceLayout.jsx) · [Workspace forms](FE/src/components/WorkspaceForms.jsx) · [React refresh hook](FE/src/services/useApiData.js)
- **Refresh events.** The API client dispatches `stockwise:data-updated` once per successful workspace mutation. The active view, sale picker, supplier fields, and dashboard summary subscribe through the same data-fetching hook and refetch in the current tab. [API client](FE/src/services/api.js) · [React refresh hook](FE/src/services/useApiData.js)
- **Frontend artifacts.** Vite builds `FE/index.html` and the React bundles and assets into `FE/dist/`. Vite and Vercel serve the SPA entry for direct route requests. The React API client reads `VITE_API_URL` during development and at build time. The previous standalone frontend files and the design mockups are in CE1. [Vite configuration](FE/vite.config.mjs) · [Vanilla source archive](CE1/archived-frontend/README.md) · [Design mockup](CE1/BEE%20Project/landing%20page/DESIGN.md)

## Demand Forecasting and Stock Status

Inventory calculates status from the item and sales lists. The Dashboard summary applies the same rules on the server. Both use the trailing 30 calendar days through today, even when the dashboard chart is set to 7D. Sales before the window count as history and contribute zero units to the calculation. [Inventory](FE/src/Inventory.jsx) · [Dashboard controller](CE2/controllers/dashboardController.js)

| Measure | Calculation |
| --- | --- |
| Average daily demand | Units sold in the 30-day window ÷ 30, including days with no sales. |
| Reorder point (ROP) | Average daily demand × the item’s stored `leadTimeDays` + the item’s `safetyStock`. Threshold comparisons use the raw ROP. Inventory rounds the displayed ROP up. |
| Days of stock | Current stock ÷ average daily demand. If demand is zero, zero stock gives zero days and positive stock has no finite estimate. Inventory shows finite estimates rounded to one decimal place. |

The first matching rule determines the status.

| Priority | Status | Condition |
| --- | --- | --- |
| 1 | No Data | Zero stock with no sales recorded through today, or zero demand and zero ROP. |
| 2 | Critical | Zero stock, stock at or below a positive safety-stock threshold, or at most two days of stock. |
| 3 | Reorder | Stock at or below ROP. |
| 4 | Healthy | Every remaining item. |

With 60 units sold over 30 days, seven days of item lead time, and five units of safety stock, demand is 2 units/day and ROP is 19. Stock of 5 is Critical, 19 is Reorder, and 20 is Healthy. Inventory filters by All, Critical, or Reorder, searches by item name or SKU, and sorts Critical first, then Reorder, Healthy, and No Data. Within each status it sorts by the displayed days of stock, with missing estimates last. [Inventory table](FE/src/components/dashboard/PriorityWatchlist.jsx) · [Inventory view](FE/src/Inventory.jsx)

## Dashboard Summary

`GET /api/dashboard/summary` accepts `range=7d` (default) or `range=30d`. The React client also sends its local `today` in `YYYY-MM-DD` and its IANA `timeZone`. An invalid range returns HTTP 400. A missing or invalid `today` uses the current date in the requested time zone. A missing or invalid `timeZone` uses the server's time zone. [API client](FE/src/services/api.js) · [Dashboard controller](CE2/controllers/dashboardController.js)

| Response key | Fields and behavior |
| --- | --- |
| `kpis` | `totalInventoryValue`, `todaySalesRevenue`, `revenueChangePct`, `todayProfit`, `profitChangePct`, `todaySalesUnits`, `salesChangePct`, `reorderCount`, `criticalCount`, and `criticalItems` (up to three names). Revenue and profit use sale-time values with current item values as the fallback for older sales. Change percentages compare with yesterday. A zero yesterday baseline yields `null` for revenue and profit and `0` for units. The Items Needing Reorder card sums `reorderCount` and `criticalCount`. |
| `stockMovement` | `range`, `series` with one `{ label, date, sold, restocked }` per calendar day, `totalSold`, `totalRestocked`, and `avgVelocity` (total units sold ÷ range days). The sales series uses the stored sale date. The restock series includes received shipments on the local receipt date. |
| `inventoryHealth` | `totalItems`, rounded `healthyPct`, and `counts` for `healthy`, `reorder`, `critical`, and `noData`. The donut displays the healthy share and can reveal the total SKU count. |
| `dailyActions.orderToday` | The most urgent Critical or Reorder item, or `null`. Critical items come first. Days of stock and then name break ties. The object contains `itemId`, `name`, `sku`, `leadTimeDays`, `supplier`, `daysLeft`, and a positive whole-number `suggestedQty`. The action opens the order dialog. |
| `dailyActions.arrivingToday` | The earliest in-transit shipment, or `null`. Ties use creation time and then ID. Its `shipmentId`, `shipmentCode`, `summary`, `expectedDate`, and `status` drive the card’s label and **Mark received** action. |
| `dailyActions.expiringSoon` | `count` and `items` with `itemId`, `name`, `sku`, and `expiryDate`, ordered by expiry. The window includes today through seven days ahead. The card links to Inventory. |
| `sidebarCounts` | `inventory` is the SKU count, `shipments` is the in-transit count, and `hasCritical` controls the Inventory badge’s critical indicator. |

[Summary controller](CE2/controllers/dashboardController.js) · [Dashboard view](FE/src/Dashboard.jsx) · [KPI strip](FE/src/components/dashboard/KpiStrip.jsx) · [Action cards](FE/src/components/dashboard/DailyActionStrip.jsx)

## Sales, Suppliers, and Shipments

- **Sales ledger.** The shared **Log Sale** form submits the item ID, quantity, and sale date, defaulting the date to the browser’s current day. The ledger displays the stored date and the local 12-hour time from `createdAt`. Search matches item name or SKU, while the header totals include every loaded sale. Revenue and profit use the per-unit values captured at entry, with current item values used when a legacy sale lacks snapshots. [Log Sale form](FE/src/components/WorkspaceForms.jsx) · [Sale controller](CE2/controllers/saleController.js) · [Sales view](FE/src/pages/Sales.jsx)
- **Supplier links.** An item can reference one supplier using `Item.supplier`. The supplier list derives `linkedItems` from those references. The directory searches by vendor name, phone, or email. Creating or editing a supplier can assign owned items by `linkedItemIds`, including moving items from another supplier. During an update, omitting that array preserves the current links and passing an empty array unlinks every item from that supplier. Deleting a supplier clears its links and keeps the items in inventory. Add Item offers the supplier list and a **No supplier** option. [Supplier controller](CE2/controllers/supplierController.js) · [Item model](CE2/models/Item.js) · [Suppliers view](FE/src/pages/Suppliers.jsx) · [Add Item supplier field](FE/src/components/AddItemSupplierField.jsx)
- **Order and arrival.** Inventory’s row-level **Order** and the Dashboard’s **Order today** open the same dialog. Quantity defaults to the item’s reorder quantity in Inventory or the dashboard’s suggestion, with a fallback of 25 when that value is zero or absent. The linked supplier’s lead time is rounded up and added to the browser’s current calendar date. If the item has no linked supplier, **Direct Supplier** uses the item’s own lead time. The operator can override the arrival date. Confirmation creates an `in_transit` shipment with the supplier’s name saved on the shipment. [Order dialog](FE/src/components/OrderDialog.jsx) · [Inventory view](FE/src/Inventory.jsx) · [Dashboard](FE/src/Dashboard.jsx) · [Shipment controller](CE2/controllers/shipmentController.js)
- **Arrival outcomes.** The Shipments list shows order code, item, expected date, quantity, supplier, and state. **Received** records the receipt timestamp and adds stock in one MongoDB transaction. **Not received** updates the state without adding stock. Both actions apply only to in-transit shipments, and finalized rows show their outcome. [Shipments view](FE/src/pages/Shipments.jsx) · [Shipment controller](CE2/controllers/shipmentController.js)

## Report Calculations and Exports

Reports fetches the items, sales, and shipments lists and assembles the report in the browser. The default 30D and the 7D presets are inclusive through today. All time is unbounded. Custom requires both dates, with From on or before To. [Reports view](FE/src/pages/Reports.jsx) · [Report calculations](FE/src/pages/reportData.js)

| Report section | Scope and calculation |
| --- | --- |
| Period P&L | Sales selected by stored sale date. Revenue is the sum of quantity × per-unit price, profit is the sum of quantity × per-unit profit, and margin is profit ÷ revenue × 100 with a zero result at zero revenue. Units Moved sums quantities and its order count is the number of sale records. |
| Inventory Valuation | Current warehouse snapshot across all items. Total stock value is stock × current unit price, and potential profit is stock × current unit profit. Expiry Value at Risk adds the stock value of items with expiry dates from today through 30 days ahead, inclusive. |
| Shipment Fulfillment Audit | Orders selected by the browser-local date of shipment creation. Counts use each selected shipment’s current status. Received and Not Received show their percentage of orders in the period, and missed units sum the quantities of `not_received` shipments. |
| Top Performers | Sales grouped by SKU where available, then sorted by profit descending. Rows show units, revenue, profit, and margin. |
| Dead Stock / Slow Movers | Current SKUs with no sales in the selected period, sorted by stock value descending. The table’s Tied-Up Capital column uses the current stock multiplied by the unit price. |

**Print / PDF** opens the browser’s print dialog. The print stylesheet hides navigation and export controls, expands the tables, and prints both SKU views. The browser can print to paper or save a PDF. [Report controls](FE/src/pages/Reports.jsx) · [Report print styles](FE/src/pages/Reports.module.css)

| CSV download | Contents |
| --- | --- |
| Sales Ledger | Sales in the selected period with date, SKU, item name, units, per-unit price and profit, revenue, and profit. |
| Inventory Valuation | All current SKUs with stock, unit price and profit, valuation, expiry, and value at risk. |
| Shipment Log | All shipments across dates and statuses with code, local date placed, expected date, local received date when present, SKU, item name, quantity, supplier, and status. |

Downloads use UTF-8 with a byte order mark and a filename of the form `stockwise-<export>-YYYY-MM-DD.csv`. The writer quotes text and prefixes text that resembles a spreadsheet formula. [CSV controls](FE/src/pages/Reports.jsx) · [CSV writer](FE/src/pages/reportData.js)

## Calendar Dates and Consistency

- **Calendar dates and timestamps.** Sales and shipments validate real `YYYY-MM-DD` calendar dates. Expiry dates keep the day entered by the operator. Dashboard and Reports use the browser time zone to group shipment events. Dashboard, Inventory, and Reports advance their current-day windows at local midnight. [Date helpers](FE/src/services/localDate.js) · [Dashboard controller](CE2/controllers/dashboardController.js) · [Report calculations](FE/src/pages/reportData.js)
- **Sales and item deletion.** A sale commits its record and the sufficient-stock decrement together. Deleting an item removes its sales and shipments in the same transaction. Historical records with missing item references display **Deleted Item** and use sale-time prices when available. [Sale controller](CE2/controllers/saleController.js) · [Item controller](CE2/controllers/itemController.js)
- **Transactional operations.** Shipment creation verifies the owned item while recording the shipment. Receipt atomically claims an in-transit shipment and commits its status and stock increment together. The Not received action also requires an in-transit shipment. A missing item rolls back the receipt. Item and supplier link changes also use transactions when they write across collections. [Shipment controller](CE2/controllers/shipmentController.js) · [Item controller](CE2/controllers/itemController.js) · [Supplier controller](CE2/controllers/supplierController.js)

## Feature Boundaries and Legacy Files

| Area | Current behavior |
| --- | --- |
| Inventory maintenance | The API supports item edits and absolute stock changes by ID. The workspace’s inventory controls expose item creation, ordering, and removal. [Item controller](CE2/controllers/itemController.js) · [Inventory view](FE/src/Inventory.jsx) |
| Purchasing | Confirm Order records an inbound shipment for internal tracking. Supplier contact details are maintained in the directory. [Order dialog](FE/src/components/OrderDialog.jsx) · [Suppliers view](FE/src/pages/Suppliers.jsx) |
| Accounts and navigation | Settings renders a placeholder. The Google sign-in button shows an informational message. StockWise saves the warehouse name on the account. The role selector is used only by the registration form. [Application routes](FE/src/App.jsx) · [Login](FE/src/pages/Login.jsx) · [Registration](FE/src/pages/Register.jsx) |
| Public landing page | The stock animation, pricing, and FAQ are static marketing content. CSV import, email/SMS alerts, and webhooks mentioned on that page have no implemented workflow. [Landing page](FE/src/pages/Landing.jsx) |
| Older frontend utilities | The archive includes the earlier storage adapter and standalone forecast functions. The current Inventory and Dashboard calculate demand in their own live paths. [Archived storage helper](CE1/archived-frontend/reorder-tool/js/storage.js) · [Archived forecast](CE1/archived-frontend/dashboard/js/forecast.js) · [Inventory](FE/src/Inventory.jsx) · [Dashboard controller](CE2/controllers/dashboardController.js) |

The root, frontend, and backend packages have no npm test script. The archived browser runner has assertions that treat asynchronous storage methods as synchronous. Manual request examples are available in the API smoke checks. [Archived storage checks](CE1/archived-frontend/reorder-tool/tests/) · [API smoke checks](test.md)
