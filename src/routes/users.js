const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/userController');
const { auth, role } = require('../middleware/auth');
router.use(auth, role('owner'));

/**
 * @openapi
 * /api/users:
 *   get:
 *     tags: [Staff]
 *     summary: List staff of my restaurant (owner)
 *     responses:
 *       200: { description: OK }
 *   post:
 *     tags: [Staff]
 *     summary: Add a cashier or kitchen user (owner)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               role: { type: string, enum: [owner, cashier, kitchen], default: cashier }
 *     responses:
 *       201: { description: Created }
 * /api/users/{id}:
 *   put:
 *     tags: [Staff]
 *     summary: Update staff user, change role, reset password or deactivate
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               role: { type: string }
 *               is_active: { type: boolean }
 *               password: { type: string }
 *     responses:
 *       200: { description: Updated }
 */
router.get('/', h(c.list));
router.post('/', h(c.create));
router.put('/:id', h(c.update));
module.exports = router;
