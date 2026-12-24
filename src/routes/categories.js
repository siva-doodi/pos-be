const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/categoryController');
const { auth, role } = require('../middleware/auth');
router.use(auth);

/**
 * @openapi
 * /api/categories:
 *   get:
 *     tags: [Categories]
 *     summary: List my restaurant categories
 *     responses:
 *       200: { description: OK }
 *   post:
 *     tags: [Categories]
 *     summary: Create a category (owner)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: Starters }
 *               sort_order: { type: integer, example: 1 }
 *     responses:
 *       201: { description: Created }
 * /api/categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Get a category
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: OK }
 *   put:
 *     tags: [Categories]
 *     summary: Update a category (owner)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               sort_order: { type: integer }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category (owner)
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
