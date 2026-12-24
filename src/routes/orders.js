
const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/orderController');
const { auth, role } = require('../middleware/auth');

router.use(auth, role('owner', 'cashier'));

/**
 * @openapi
 * /api/orders:
 *   get:
 *     tags:
 *       - Orders
 *     summary: List bills (default status=open)
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [open, paid, cancelled]
 *     responses:
 *       200:
 *         description: OK
 *
 *   post:
 *     tags:
 *       - Orders
 *     summary: Open the bill of a table (returns the existing open bill if present)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - table_id
 *             properties:
 *               table_id:
 *                 type: integer
 *                 example: 1
 *               client_order_id:
 *                 type: string
 *                 maxLength: 80
 *                 description: Stable client-generated ID for safe retry
 *     responses:
 *       201:
 *         description: New bill opened
 *       200:
 *         description: Existing open bill
 *
 * /api/orders/offline-sync:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Idempotently apply queued POS actions after an offline period
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - actions
 *             properties:
 *               actions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Actions synced; already-applied action IDs are safe to retry
 *       409:
 *         description: Offline table conflict; queue is retained for manual resolution
 *
 * /api/orders/summary:
 *   get:
 *     tags:
 *       - Reports
 *     summary: Open tables, tickets in kitchen and sales today
 *     responses:
 *       200:
 *         description: OK
 *
 * /api/orders/{id}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get a bill with its items
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 *
 * /api/orders/{id}/items:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Add a dish to the bill (quantity +1 by default, use -1 to decrease)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - menu_item_id
 *             properties:
 *               menu_item_id:
 *                 type: integer
 *                 example: 1
 *               quantity:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Updated bill
 *
 * /api/orders/{id}/unsent:
 *   delete:
 *     tags:
 *       - Orders
 *     summary: Clear button - remove items not yet sent to the kitchen
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Updated bill
 *
 * /api/orders/{id}/send-to-kitchen:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Send new items to the kitchen (creates a ticket, real-time event ticket:new)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       201:
 *         description: Ticket created
 *       400:
 *         description: Nothing new to send
 *
 * /api/orders/{id}/bill:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Receipt data for the bill preview
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 *
 * /api/orders/{id}/print:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Print bill - logs the print and returns receipt data
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 *
 * /api/orders/{id}/pay:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Take payment, close the bill and free the table
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi]
 *                 default: cash
 *     responses:
 *       200:
 *         description: Paid
 */

router.post('/offline-sync', h(c.syncOffline));
router.get('/', h(c.list));
router.post('/', h(c.open));
router.get('/summary', h(c.summary));
router.get('/:id', h(c.get));
router.post('/:id/items', h(c.addItem));
router.delete('/:id/unsent', h(c.clearUnsent));
router.post('/:id/send-to-kitchen', h(c.sendToKitchen));
router.get('/:id/bill', h(c.bill));
router.post('/:id/print', h(c.print));
router.post('/:id/pay', h(c.pay));

module.exports = router;
