const { MenuItem, Category } = require('../models');
const ApiError = require('../utils/ApiError');
const crud = require('../utils/crud')(MenuItem, {
  fields: ['category_id', 'name', 'description', 'price', 'is_veg', 'is_available', 'sort_order'],
  order: [['sort_order', 'ASC'], ['id', 'ASC']],
  include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
  label: 'Menu item'
});
const checkCategory = async (req) => {
  if (req.body.category_id) {
    const c = await Category.findOne({ where: { id: req.body.category_id, restaurant_id: req.user.restaurant_id } });
    if (!c) throw new ApiError(400, 'category_id does not belong to your restaurant');
  }
};
exports.list = async (req, res) => {
  const where = { restaurant_id: req.user.restaurant_id };
  if (req.query.category_id) where.category_id = req.query.category_id;
  if (req.query.available === 'true') where.is_available = true;
  res.json({ data: await MenuItem.findAll({ where, order: [['sort_order', 'ASC'], ['id', 'ASC']], include: crud.include }) });
};
exports.get = crud.get;
exports.create = async (req, res) => { await checkCategory(req); return crud.create(req, res); };
exports.update = async (req, res) => { await checkCategory(req); return crud.update(req, res); };
exports.remove = crud.remove;
