const { DiningTable, Order, OrderItem } = require('../models');
const ApiError = require('../utils/ApiError');
const crud = require('../utils/crud')(DiningTable, { fields: ['name', 'seats', 'status'], label: 'Table' });
// Each table comes with its open bill summary (item_count, total) so the UI can show "5 items".
exports.list = async (req, res) => {
  const rid = req.user.restaurant_id;
  const tables = await DiningTable.findAll({ where: { restaurant_id: rid }, order: [['id', 'ASC']] });
  const open = await Order.findAll({ where: { restaurant_id: rid, status: 'open' }, include: [{ model: OrderItem, as: 'items' }] });
  const byTable = Object.fromEntries(open.map((o) => [o.table_id, o]));
  res.json({ data: tables.map((t) => {
    const o = byTable[t.id];
    return { ...t.toJSON(), open_order_id: o ? o.id : null, item_count: o ? o.items.reduce((a, i) => a + i.quantity, 0) : 0, total: o ? o.total : 0 };
  }) });
};
exports.get = crud.get; exports.create = crud.create; exports.update = crud.update; exports.remove = crud.remove;
// Create many tables at once: { count: 8, prefix: "T", seats: 4 } -> T1..T8
exports.bulk = async (req, res) => {
  const { count, prefix = 'T', seats = 4 } = req.body;
  if (!Number.isInteger(count) || count < 1 || count > 200) throw new ApiError(400, 'count must be an integer between 1 and 200');
  const existing = await DiningTable.count({ where: { restaurant_id: req.user.restaurant_id } });
  const rows = Array.from({ length: count }, (_, i) => ({ restaurant_id: req.user.restaurant_id, name: `${prefix}${existing + i + 1}`, seats }));
  res.status(201).json({ data: await DiningTable.bulkCreate(rows) });
};
