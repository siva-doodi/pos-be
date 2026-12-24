const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/menuController');
const { auth, role } = require('../middleware/auth');
router.use(auth);

/**
 * @openapi
 * /api/menu:
 *   get:
 *     tags: [Menu]
 *     summary: List menu items (the dish cards in the POS)
 *     parameters:
 *       - { in: query, name: category_id, schema: { type: integer } }
 *       - { in: query, name: available, schema: { type: boolean }, description: "true = only available items" }
 *     responses:
 *       200: { description: OK }
 *   post:
 *     tags: [Menu]
 *     summary: Add a dish (owner)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price]
 *             properties:
 *               category_id: { type: integer }
 *               name: { type: string, example: Paneer Tikka }
 *               description: { type: string, example: Smoky tandoor cubes }
 *               price: { type: number, example: 260 }
 *               is_veg: { type: boolean, default: true }
 *               is_available: { type: boolean, default: true }
 *     responses:
 *       201: { description: Created }
 * /api/menu/{id}:
 *   get:
 *     tags: [Menu]
 *     summary: Get a dish
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: OK }
 *   put:
 *     tags: [Menu]
 *     summary: Update a dish, price or availability (owner)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               category_id: { type: integer }
 *               name: { type: string }
 *               description: { type: string }
 *               price: { type: number }
 *               is_veg: { type: boolean }
 *               is_available: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Menu]
 *     summary: Delete a dish (owner)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Deleted }
 */
router.get('/', h(c.list));
router.get('/:id', h(c.get));
router.post('/', role('owner'), h(c.create));
router.put('/:id', role('owner'), h(c.update));
router.delete('/:id', role('owner'), h(c.remove));
module.exports = router;
