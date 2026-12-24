const bcrypt = require('bcryptjs');
const { sequelize, Restaurant, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { sign } = require('../middleware/auth');

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 6);

// Creates a new restaurant (tenant) and its owner account.
exports.register = async (req, res) => {
  const { restaurant_name, name, email, password, phone, address } = req.body;
  if (!restaurant_name || !name || !email || !password) throw new ApiError(400, 'restaurant_name, name, email and password are required');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  const result = await sequelize.transaction(async (t) => {
    const restaurant = await Restaurant.create({ name: restaurant_name, slug: slugify(restaurant_name), phone, address }, { transaction: t });
    const user = await User.create({ restaurant_id: restaurant.id, name, email: email.toLowerCase(), password_hash: await bcrypt.hash(password, 10), role: 'owner' }, { transaction: t });
    return { restaurant, user };
  });
  res.status(201).json({ data: { token: sign(result.user), user: result.user, restaurant: result.restaurant } });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'email and password are required');
  const user = await User.scope('withPassword').findOne({ where: { email: email.toLowerCase() } });
  if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) throw new ApiError(401, 'Invalid email or password');
  const restaurant = await Restaurant.findByPk(user.restaurant_id);
  const safe = user.toJSON(); delete safe.password_hash;
  res.json({ data: { token: sign(user), user: safe, restaurant } });
};

exports.me = async (req, res) => {
  const user = await User.findByPk(req.user.id);
  const restaurant = await Restaurant.findByPk(req.user.restaurant_id);
  res.json({ data: { user, restaurant } });
};

exports.updateRestaurant = async (req, res) => {
  const r = await Restaurant.findByPk(req.user.restaurant_id);
  await r.update(Object.fromEntries(['name', 'phone', 'address', 'location', 'gst_number', 'receipt_footer', 'receipt_paper_width', 'currency'].filter((k) => req.body[k] !== undefined).map((k) => [k, req.body[k]])));
  res.json({ data: r });
};
