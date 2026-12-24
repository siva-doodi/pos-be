const router = require('express').Router();
const h = require('../utils/asyncHandler');
const c = require('../controllers/authController');
const { auth, role } = require('../middleware/auth');

/**
 * @openapi
 * tags:
 *   - name: Auth
 *   - name: Staff
 *   - name: Categories
 *   - name: Menu
 *   - name: Tables
 *   - name: Orders
 *   - name: Kitchen
 *   - name: Reports
 */

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new restaurant and its owner account
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [restaurant_name, name, email, password]
 *             properties:
 *               restaurant_name: { type: string, example: Bluebell Kitchen }
 *               name: { type: string, example: Asha }
 *               email: { type: string, example: asha@bluebell.com }
 *               password: { type: string, example: secret123 }
 *               phone: { type: string }
 *               address: { type: string }
 *     responses:
 *       201: { description: Restaurant and owner created, returns JWT token }
 *       409: { description: Email already registered }
 */
router.post('/register', h(c.register));

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login and get a JWT token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: owner@bluebell.com }
 *               password: { type: string, example: password123 }
 *     responses:
 *       200: { description: Token, user and restaurant }
 *       401: { description: Invalid credentials }
 */
router.post('/login', h(c.login));

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Current user and restaurant
 *     responses:
 *       200: { description: OK }
 *   put:
 *     tags: [Auth]
 *     summary: Update restaurant profile (owner only)
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               currency: { type: string, example: INR }
 *     responses:
 *       200: { description: Updated restaurant }
 */
router.get('/me', auth, h(c.me));
router.put('/me', auth, role('owner'), h(c.updateRestaurant));

module.exports = router;
