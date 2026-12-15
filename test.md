# Manual API checks

Use a disposable local StockWise account and database for these requests. See the local setup and API reference in the README. [README](README.md)

Send JSON bodies with `Content-Type: application/json`. After signup or login, use the returned token in `Authorization: Bearer <JWT>` for protected requests. Replace `<item-id>`, `<supplier-id>`, and `<shipment-id>` with the returned document IDs. Use the current local date in `YYYY-MM-DD` format for `<local-date>` and the URL-encoded local IANA time zone for `<encoded-time-zone>`, such as `Asia%2FKolkata`.

## Account and session

| Request | Body | Expected result |
| --- | --- | --- |
| `GET /api/health` | — | HTTP 200 with `{"status":"ok"}`. |
| `POST /api/auth/register` | `{"name":"Example Operator","email":"operator@example.com","password":"<local-test-password>"}` | HTTP 201 with `_id`, `name`, `email`, and `token`. Use a fresh email on repeat runs. |
| `POST /api/auth/login` | `{"email":"operator@example.com","password":"<local-test-password>"}` | HTTP 200 with the same response fields. Invalid credentials return HTTP 401. |
| `GET /api/items` without a token | — | HTTP 401. |

## Inventory, sales, shipments, and suppliers

Run these in order against the same local account.

| Request | Body | Expected result |
| --- | --- | --- |
| `POST /api/suppliers` | `{"name":"Example Supplier","leadTimeDays":3}` | HTTP 201. Save the supplier `_id`. |
| `POST /api/items` | `{"name":"Example Item","sku":"EX-001","currentStock":10,"leadTimeDays":5,"safetyStock":2,"unitPrice":100,"unitProfit":25,"supplier":"<supplier-id>"}` | HTTP 201. Save the item `_id`. `GET /api/suppliers` now includes the SKU under this supplier's `linkedItems`. |
| `POST /api/sales` | `{"itemId":"<item-id>","quantitySold":3,"date":"<local-date>"}` | HTTP 201 with `remainingStock: 7` and the sale's price and profit snapshots. |
| `POST /api/sales` | `{"itemId":"<item-id>","quantitySold":8,"date":"<local-date>"}` | HTTP 400 for insufficient stock. `GET /api/items/<item-id>` still shows 7 units. |
| `POST /api/shipments` | `{"itemId":"<item-id>","quantity":5,"expectedDate":"<local-date>","supplierName":"Example Supplier"}` | HTTP 201 with status `in_transit`. Save the shipment `_id`. Stock is still 7. |
| `PATCH /api/shipments/<shipment-id>/receive` | — | HTTP 200 with status `received` in `shipment` and 12 units in `updatedItem.currentStock`. Repeating the request returns HTTP 400 and stock stays at 12. |
| `POST /api/shipments` again, then `PATCH /api/shipments/<shipment-id>/not-received` with the new ID | Same shipment-create body, then no PATCH body | HTTP 200 for the PATCH with status `not_received`. Stock stays at 12. |
| `GET /api/dashboard/summary?range=7d&today=<local-date>&timeZone=<encoded-time-zone>` | — | With a fresh account and matching local day and time zone, today's totals are 3 units, ₹300 revenue, and ₹75 profit. The stock movement series counts 5 restocked units. |
| `DELETE /api/suppliers/<supplier-id>` | — | HTTP 200. A subsequent item read returns a null supplier. |
| `DELETE /api/items/<item-id>` | — | HTTP 200. Subsequent sales and shipment list requests omit the deleted item's records. |

## Legacy checks

The archived browser storage runner and Node logic script target earlier storage and forecasting behavior. Neither application package declares an npm test script. [Archived checks](CE1/archived-frontend/reorder-tool/tests/) · [Frontend package](FE/package.json) · [Backend package](CE2/package.json)
