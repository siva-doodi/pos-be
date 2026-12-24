# Restaurant POS Backend (multi-restaurant)

Node.js + Express + Sequelize + **MySQL** + Swagger + Socket.IO (PostgreSQL also supported).
Many restaurants can register; each one has its own tables, menu, staff, bills and kitchen board
(every row carries `restaurant_id`, taken from the login token, so data is never shared between restaurants).

## Run in 5 steps
```bash
docker compose up -d db          # MySQL 8, or use your own MySQL (create database pos_db)
cp .env.example .env             # set JWT_SECRET
npm install
npm run setup                    # migrations + demo data (Bluebell, 29 dishes, 8 tables)
npm run dev
```
- Swagger docs: http://localhost:4000/api-docs (login, click **Authorize**, paste the token)
- Demo logins (password `password123`): owner@bluebell.com, cashier@bluebell.com, kitchen@bluebell.com
- New restaurant: `POST /api/auth/register` then add tables (`POST /api/tables/bulk`), categories and menu.
- Plain SQL alternative: run `schema.sql` in MySQL (`mysql -u root -p < schema.sql`) instead of `npm run migrate`.
- PostgreSQL instead? Set `DB_DIALECT=postgres` and `DB_PORT=5432` in `.env`; plain SQL is in `schema.postgres.sql`.

## How the POS screens map to the API
| POS screen | API |
|---|---|
| Table buttons T1..T8 with "5 items" | `GET /api/tables` |
| Category chips and dish cards | `GET /api/categories`, `GET /api/menu` |
| Tap a dish / + / - on a card | `POST /api/orders` (open bill for table) then `POST /api/orders/:id/items` with `quantity` 1 or -1 |
| Clear | `DELETE /api/orders/:id/unsent` |
| Send to kitchen | `POST /api/orders/:id/send-to-kitchen` |
| Print bill (receipt preview) | `POST /api/orders/:id/print` |
| Take payment | `POST /api/orders/:id/pay` |
| Kitchen board | `GET /api/kitchen/tickets`, `PATCH /api/kitchen/tickets/:id/advance` |
| Header stats | `GET /api/orders/summary` |
| Offline queue sync | `POST /api/orders/offline-sync` (authenticated, idempotent batch) |

## Real-time (Socket.IO)
```js
const socket = io('http://localhost:4000', { auth: { token } });
socket.on('ticket:new', t => {});      // kitchen screen: new order arrived
socket.on('ticket:updated', t => {});  // status changed
socket.on('order:updated', o => {});   // bill changed
socket.on('table:updated', x => {});   // table freed
```
Clients only receive events of their own restaurant.

## Roles
owner (everything), cashier (orders, read menu/tables), kitchen (kitchen board).

## Structure
```
src/config       database config, swagger, socket
src/migrations   12 migration files
src/models       Sequelize models and associations
src/controllers  business logic
src/routes       Express routes + Swagger annotations
src/middleware   JWT auth, roles, error handler
src/seeders      demo restaurant
```

## Offline POS and safe synchronization
- Open the Orders screen once while signed in and connected. The browser stores the restaurant catalog, open bills, the Orders app shell and required static assets on that device.
- If the connection drops, the already-open Orders screen continues using IndexedDB. Adding/removing items, clearing unsent items, sending kitchen batches, printing a receipt and taking a cash payment are recorded in a persistent local action queue.
- When the connection returns and the Orders page is open again, the frontend posts queued actions to `POST /api/orders/offline-sync`. The backend uses the authenticated user's `restaurant_id`; it does not trust a restaurant ID sent by the browser.
- Every action has a unique ID and every locally-created order has a client order ID. The database stores these IDs so retrying after a lost response does not create duplicate items, kitchen tickets, print logs or payments. Offline item name/price snapshots and the original kitchen/print/payment timestamps are retained when syncing.
- Run the new migrations before using this feature: `npm run migrate`. The added migrations are `20260101000011-add-client-order-id.js` and `20260101000012-create-offline-sync-actions.js`.
- Offline receipts are marked `OFFLINE COPY · SYNC PENDING`; the backend assigns the final bill number during sync. A browser print dialog still requires the computer and thermal printer to be powered on and connected.
- Keep the POS Orders page open when the network drops. The service worker caches the authenticated Orders page for offline reload on that same browser/device and clears that private page cache when the user signs out. Do not use offline mode on a shared/public computer.
- The offline cache is device-local. It is not shared between terminals. If another terminal opens a bill for a table while this device is offline, the sync is paused with a conflict instead of silently merging two bills. Use one terminal per table while offline and resolve any conflict before retrying.
