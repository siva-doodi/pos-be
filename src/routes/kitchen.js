const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/kitchenController');
const { auth, role } = require('../middleware/auth');
router.use(auth, role('owner', 'kitchen'));

/**
 * @openapi
 * /api/kitchen/tickets:
 *   get:
 *     tags: [Kitchen]
 *     summary: Kitchen board - open tickets (new, cooking, ready)
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [new, cooking, ready, done] } }
 *     responses:
 *       200: { description: OK }
 * /api/kitchen/tickets/{id}/advance:
 *   patch:
 *     tags: [Kitchen]
 *     summary: Move ticket forward - new to cooking to ready to done
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Updated ticket (real-time event ticket:updated) }
 *       409: { description: Already done }
 */
router.get('/tickets', h(c.list));
router.patch('/tickets/:id/advance', h(c.advance));
module.exports = router;
