const { KitchenTicket, KitchenTicketItem, DiningTable } = require('../models');
const ApiError = require('../utils/ApiError');
const { emit } = require('../config/socket');
const include = [{ model: KitchenTicketItem, as: 'items' }, { model: DiningTable, as: 'table' }];
const loadTicket = (id, rid) => KitchenTicket.findOne({ where: { id, restaurant_id: rid }, include });
exports.loadTicket = loadTicket;

exports.list = async (req, res) => {
  const where = { restaurant_id: req.user.restaurant_id };
  if (req.query.status) where.status = req.query.status;
  else where.status = ['new', 'cooking', 'ready']; // open tickets only
  res.json({ data: await KitchenTicket.findAll({ where, include, order: [['sent_at', 'ASC']] }) });
};

const NEXT = { new: 'cooking', cooking: 'ready', ready: 'done' };
const STAMP = { cooking: 'started_at', ready: 'ready_at', done: 'done_at' };
// new -> cooking -> ready -> done
exports.advance = async (req, res) => {
  const t = await loadTicket(req.params.id, req.user.restaurant_id);
  if (!t) throw new ApiError(404, 'Ticket not found');
  const next = NEXT[t.status];
  if (!next) throw new ApiError(409, 'Ticket is already done');
  await t.update({ status: next, [STAMP[next]]: new Date() });
  emit(req.user.restaurant_id, 'ticket:updated', t);
  res.json({ data: t });
};
