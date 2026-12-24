const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/tableController');
const { auth, role } = require('../middleware/auth');
router.use(auth);

/**
 * @openapi
 * /api/tables:
 *   get:
 *     tags: [Tables]
 *     summary: List tables with open bill summary (item_count, total)
 *     responses:
 *       200: { description: OK }
 *   post:
 *     tags: [Tables]
 *     summary: Add one table (owner)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: T9 }
 *               seats: { type: integer, example: 4 }
 *     responses:
 *       201: { description: Created }
 * /api/tables/bulk:
 *   post:
 *     tags: [Tables]
 *     summary: Create many tables at once, e.g. T1..T8 (owner)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [count]
 *             properties:
 *               count: { type: integer, example: 8 }
 *               prefix: { type: string, example: T }
 *               seats: { type: integer, example: 4 }
 *     responses:
 *       201: { description: Created }
 * /api/tables/{id}:
 *   get:
 *     tags: [Tables]
 *     summary: Get a table
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: OK }
 *   put:
 *     tags: [Tables]
 *     summary: Rename or change seats (owner)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               seats: { type: integer }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Tables]
 *     summary: Delete a table (owner)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Deleted }
 */
router.get('/', h(c.list));
router.post('/bulk', role('owner'), h(c.bulk));
router.get('/:id', h(c.get));
router.post('/', role('owner'), h(c.create));
router.put('/:id', role('owner'), h(c.update));
router.delete('/:id', role('owner'), h(c.remove));
module.exports = router;
