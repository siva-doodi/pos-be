const bcrypt = require('bcryptjs');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
// Owner manages staff (cashier / kitchen) of their own restaurant.
exports.list = async (req, res) => res.json({ data: await User.findAll({ where: { restaurant_id: req.user.restaurant_id }, order: [['id', 'ASC']] }) });
exports.create = async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) throw new ApiError(400, 'name, email and password are required');
  if (!['cashier', 'kitchen', 'owner'].includes(role || 'cashier')) throw new ApiError(400, 'role must be owner, cashier or kitchen');
  const u = await User.create({ restaurant_id: req.user.restaurant_id, name, email: email.toLowerCase(), password_hash: await bcrypt.hash(password, 10), role: role || 'cashier' });
  res.status(201).json({ data: u });
};
exports.update = async (req, res) => {
  const u = await User.findOne({ where: { id: req.params.id, restaurant_id: req.user.restaurant_id } });
  if (!u) throw new ApiError(404, 'User not found');
  const patch = {};
  ['name', 'role', 'is_active'].forEach((k) => { if (req.body[k] !== undefined) patch[k] = req.body[k]; });
  if (req.body.password) patch.password_hash = await bcrypt.hash(req.body.password, 10);
  await u.update(patch);
  res.json({ data: u });
};
