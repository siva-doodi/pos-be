const { Op } = require('sequelize');
const {
  sequelize, Order, OrderItem, MenuItem, DiningTable, KitchenTicket,
  KitchenTicketItem, BillPrint, Restaurant, OfflineSyncAction
} = require('../models');
const ApiError = require('../utils/ApiError');
const { emit } = require('../config/socket');
const { loadTicket } = require('./kitchenController');

const include = [{ model: OrderItem, as: 'items' }, { model: DiningTable, as: 'table' }];
const findOrder = async (id, rid, t) => {
  const o = await Order.findOne({
    where: { id, restaurant_id: rid }, include,
    order: [[{ model: OrderItem, as: 'items' }, 'id', 'ASC']], transaction: t
  });
  if (!o) throw new ApiError(404, 'Order not found');
  return o;
};
const recalc = async (order, t) => {
  const items = await OrderItem.findAll({ where: { order_id: order.id }, transaction: t });
  const sum = Math.round(items.reduce((a, i) => a + Number(i.unit_price) * i.quantity, 0) * 100) / 100;
  await order.update({ subtotal: sum, total: sum }, { transaction: t });
};
const publish = async (id, rid) => {
  const o = await findOrder(id, rid);
  emit(rid, 'order:updated', o);
  return o;
};
const findByClientId = (clientOrderId, rid, t) => Order.findOne({
  where: { restaurant_id: rid, client_order_id: clientOrderId }, transaction: t
});
const getAction = (rid, actionId, t) => OfflineSyncAction.findOne({
  where: { restaurant_id: rid, action_id: actionId }, transaction: t
});
const saveAction = (rid, actionId, type, orderId, t, ticketId) => OfflineSyncAction.create({
  restaurant_id: rid, action_id: actionId, action_type: type, order_id: orderId || null, ticket_id: ticketId || null
}, { transaction: t });
const occurredAt = (value) => {
  if (typeof value !== 'string') return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};
const ensureActionId = (value) => {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || value.length > 80) throw new ApiError(400, 'Invalid action_id');
  return value;
};

async function applyAddItem(order, body, rid, t, useOfflineSnapshot = false) {
  if (order.status !== 'open') throw new ApiError(409, 'Order is not open');
  const qty = Number.isInteger(body.quantity) ? body.quantity : 1;
  if (!Number.isInteger(body.menu_item_id) || body.menu_item_id <= 0) throw new ApiError(400, 'Invalid menu_item_id');
  if (!qty || Math.abs(qty) > 500) throw new ApiError(400, 'Invalid item quantity');
  const menu = await MenuItem.findOne({ where: { id: body.menu_item_id, restaurant_id: rid }, transaction: t });
  const snapshotName = body.snapshot_name;
  const snapshotPrice = Number(body.snapshot_unit_price);
  const hasSnapshot = useOfflineSnapshot && body.snapshot_unit_price !== undefined && body.snapshot_unit_price !== null && typeof snapshotName === 'string' && snapshotName.trim().length > 0 && snapshotName.length <= 150 && Number.isFinite(snapshotPrice) && snapshotPrice >= 0;
  if (useOfflineSnapshot && !hasSnapshot) throw new ApiError(400, 'Offline item is missing its saved name or price');
  if (!menu) throw new ApiError(404, 'Menu item no longer exists in this restaurant. Restore the menu item, then retry offline sync.');
  if (menu && qty > 0 && !menu.is_available && !useOfflineSnapshot) throw new ApiError(409, 'Menu item is not available');
  const itemName = hasSnapshot ? snapshotName : menu.name;
  const itemPrice = hasSnapshot ? snapshotPrice : Number(menu.price);
  const menuItemId = menu.id;
  const lineWhere = { order_id: order.id, menu_item_id: menuItemId };
  const line = await OrderItem.findOne({ where: lineWhere, transaction: t });
  if (!line) {
    if (qty <= 0) throw new ApiError(400, 'Item is not on the bill');
    await OrderItem.create({ order_id: order.id, menu_item_id: menuItemId, name: itemName, unit_price: itemPrice, quantity: qty }, { transaction: t });
  } else {
    const next = Math.max(line.sent_qty, line.quantity + qty);
    if (next <= 0) await line.destroy({ transaction: t });
    else await line.update({ quantity: next }, { transaction: t });
  }
  await recalc(order, t);
  if (order.table_id) await DiningTable.update({ status: 'occupied' }, { where: { id: order.table_id, restaurant_id: rid }, transaction: t });
}

async function applyClear(order, t) {
  if (order.status !== 'open') throw new ApiError(409, 'Order is not open');
  for (const item of order.items) {
    if (item.sent_qty === 0) await item.destroy({ transaction: t });
    else await item.update({ quantity: item.sent_qty }, { transaction: t });
  }
  await recalc(order, t);
}

async function applySend(order, rid, t, sentAt) {
  if (order.status !== 'open') throw new ApiError(409, 'Order is not open');
  const pending = order.items.filter((i) => i.quantity > i.sent_qty);
  if (!pending.length) throw new ApiError(400, 'No new items to send');
  const ticket = await KitchenTicket.create({
    restaurant_id: rid, order_id: order.id, table_id: order.table_id,
    status: 'new', sent_at: occurredAt(sentAt)
  }, { transaction: t });
  await KitchenTicketItem.bulkCreate(pending.map((i) => ({
    ticket_id: ticket.id, name: i.name, quantity: i.quantity - i.sent_qty
  })), { transaction: t });
  for (const item of pending) await item.update({ sent_qty: item.quantity }, { transaction: t });
  return ticket.id;
}

async function applyPay(order, body, rid, t) {
  if (order.status === 'paid') return;
  if (order.status !== 'open') throw new ApiError(409, 'Order is not open');
  if (!order.items.length) throw new ApiError(400, 'Bill is empty');
  const method = body.payment_method || 'cash';
  if (!['cash', 'card', 'upi'].includes(method)) throw new ApiError(400, 'Invalid payment method');
  await order.update({ status: 'paid', paid_at: occurredAt(body.occurred_at), payment_method: method }, { transaction: t });
  if (order.table_id) await DiningTable.update({ status: 'free' }, { where: { id: order.table_id, restaurant_id: rid }, transaction: t });
}

async function resolveActionOrder(action, rid, t, userId) {
  const clientOrderId = typeof action.client_order_id === 'string' ? action.client_order_id.trim() : '';
  if (clientOrderId.length > 80) throw new ApiError(400, 'Invalid client_order_id');

  // A client-generated ID is authoritative. Never interpret a local numeric
  // order_id (for example 14 or 15) as a server ID when this value is present.
  if (clientOrderId) {
    const byClientId = await findByClientId(clientOrderId, rid, t);
    if (byClientId) {
      if (Number.isInteger(action.order_id) && action.order_id > 0 && byClientId.id !== action.order_id) {
        // Offline/local IDs can collide with unrelated server IDs. The stable
        // client ID wins; do not reject or attach this action to the numeric ID.
      }
      return findOrder(byClientId.id, rid, t);
    }

    // Existing online bills use the explicit server-<id> convention.
    const serverMatch = /^server-(\d+)$/.exec(clientOrderId);
    if (serverMatch) {
      const serverId = Number(serverMatch[1]);
      const serverOrder = await findOrder(serverId, rid, t);
      if (Number.isInteger(action.order_id) && action.order_id > 0 && action.order_id !== serverId) {
        throw new ApiError(409, 'Offline order reference does not match the server order.');
      }
      return serverOrder;
    }

    // Recovery path for older clients whose queue lost the `open` action:
    // the first item/action can safely create the order using the local draft's
    // table_id, then later actions resolve by this same client_order_id.
    if (!Number.isInteger(action.table_id) || action.table_id <= 0) {
      throw new ApiError(404, 'Offline order was not created and its table_id is missing. Keep the pending queue and restore the bill table reference before retrying.');
    }
    const table = await DiningTable.findOne({ where: { id: action.table_id, restaurant_id: rid }, transaction: t });
    if (!table) throw new ApiError(404, 'Table not found while recovering offline bill.');
    const existingOpenOrder = await Order.findOne({ where: { restaurant_id: rid, table_id: table.id, status: 'open' }, transaction: t });
    if (existingOpenOrder) {
      throw new ApiError(409, 'This table already has another open bill. The offline bill was not attached to it.');
    }
    const last = await Order.max('bill_no', { where: { restaurant_id: rid }, transaction: t });
    const recovered = await Order.create({
      restaurant_id: rid,
      table_id: table.id,
      bill_no: (last || 1000) + 1,
      opened_by: userId,
      client_order_id: clientOrderId
    }, { transaction: t });
    return findOrder(recovered.id, rid, t);
  }

  // Legacy actions without a client ID can only use a positive server ID.
  if (Number.isInteger(action.order_id) && action.order_id > 0) {
    return findOrder(action.order_id, rid, t);
  }
  throw new ApiError(404, 'Offline order reference was not found');
}

exports.list = async (req, res) => {
  const where = { restaurant_id: req.user.restaurant_id, status: req.query.status || 'open' };
  res.json({ data: await Order.findAll({ where, include, order: [['id', 'DESC']] }) });
};
exports.get = async (req, res) => res.json({ data: await findOrder(req.params.id, req.user.restaurant_id) });

// Online and offline clients share the same client_order_id. Retrying an uncertain
// request therefore returns the original order instead of opening another bill.
exports.open = async (req, res) => {
  const rid = req.user.restaurant_id;
  const table = await DiningTable.findOne({ where: { id: req.body.table_id, restaurant_id: rid } });
  if (!table) throw new ApiError(404, 'Table not found');
  const clientOrderId = req.body.client_order_id || null;
  if (clientOrderId && (typeof clientOrderId !== 'string' || clientOrderId.length > 80)) throw new ApiError(400, 'Invalid client_order_id');
  let order = clientOrderId ? await Order.findOne({ where: { restaurant_id: rid, client_order_id: clientOrderId } }) : null;
  if (order && order.table_id !== table.id) throw new ApiError(409, 'client_order_id is already assigned to another table');
  if (!order) order = await Order.findOne({ where: { restaurant_id: rid, table_id: table.id, status: 'open' } });
  const created = !order;
  if (!order) {
    const last = await Order.max('bill_no', { where: { restaurant_id: rid } });
    order = await Order.create({ restaurant_id: rid, table_id: table.id, bill_no: (last || 1000) + 1, opened_by: req.user.id, client_order_id: clientOrderId });
  } else if (clientOrderId && !order.client_order_id) {
    await order.update({ client_order_id: clientOrderId });
  }
  res.status(created ? 201 : 200).json({ data: await findOrder(order.id, rid) });
};

exports.addItem = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actionId = ensureActionId(req.body.action_id);
  await sequelize.transaction(async (t) => {
    if (actionId && await getAction(rid, actionId, t)) return;
    const order = await findOrder(req.params.id, rid, t);
    await applyAddItem(order, req.body, rid, t);
    if (actionId) await saveAction(rid, actionId, 'add_item', order.id, t);
  });
  res.json({ data: await publish(req.params.id, rid) });
};

exports.clearUnsent = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actionId = ensureActionId(req.body?.action_id);
  await sequelize.transaction(async (t) => {
    if (actionId && await getAction(rid, actionId, t)) return;
    const order = await findOrder(req.params.id, rid, t);
    await applyClear(order, t);
    if (actionId) await saveAction(rid, actionId, 'clear_unsent', order.id, t);
  });
  res.json({ data: await publish(req.params.id, rid) });
};

exports.sendToKitchen = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actionId = ensureActionId(req.body?.action_id);
  let ticketId = null;
  await sequelize.transaction(async (t) => {
    const previous = actionId ? await getAction(rid, actionId, t) : null;
    if (previous) { ticketId = previous.ticket_id; return; }
    const order = await findOrder(req.params.id, rid, t);
    ticketId = await applySend(order, rid, t, req.body?.occurred_at);
    if (actionId) await saveAction(rid, actionId, 'send_to_kitchen', order.id, t, ticketId);
  });
  const order = await publish(req.params.id, rid);
  if (ticketId) {
    const ticket = await loadTicket(ticketId, rid);
    emit(rid, 'ticket:new', ticket);
    return res.status(201).json({ data: { ticket, order } });
  }
  return res.json({ data: { ticket: null, order } });
};

const billPayload = (o, r) => ({
  bill_no: o.bill_no, date: new Date(), status: o.status,
  restaurant: { name: r.name, address: r.address, phone: r.phone, location: r.location, gst_number: r.gst_number, receipt_footer: r.receipt_footer, receipt_paper_width: r.receipt_paper_width, currency: r.currency },
  table: o.table ? o.table.name : null,
  items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, unit_price: i.unit_price, amount: Math.round(i.unit_price * i.quantity * 100) / 100 })),
  total: o.total
});
exports.bill = async (req, res) => {
  const o = await findOrder(req.params.id, req.user.restaurant_id);
  res.json({ data: billPayload(o, await Restaurant.findByPk(req.user.restaurant_id)) });
};
exports.print = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actionId = ensureActionId(req.body?.action_id);
  let order;
  await sequelize.transaction(async (t) => {
    const duplicate = actionId ? await getAction(rid, actionId, t) : null;
    order = await findOrder(req.params.id, rid, t);
    if (!duplicate) {
      if (!order.items.length) throw new ApiError(400, 'Bill is empty');
      await BillPrint.create({ order_id: order.id, printed_by: req.user.id, printed_at: occurredAt(req.body?.occurred_at) }, { transaction: t });
      if (actionId) await saveAction(rid, actionId, 'print', order.id, t);
    }
  });
  order = await findOrder(req.params.id, rid);
  res.json({ data: billPayload(order, await Restaurant.findByPk(rid)) });
};

exports.pay = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actionId = ensureActionId(req.body?.action_id);
  await sequelize.transaction(async (t) => {
    if (actionId && await getAction(rid, actionId, t)) return;
    const order = await findOrder(req.params.id, rid, t);
    await applyPay(order, req.body || {}, rid, t);
    if (actionId) await saveAction(rid, actionId, 'pay', order.id, t);
  });
  const o = await publish(req.params.id, rid);
  if (o.table_id && o.status === 'paid') emit(rid, 'table:updated', { table_id: o.table_id, status: 'free' });
  res.json({ data: o });
};

/**
 * Applies queued browser actions in their original order in one DB transaction.
 * Every action has a unique client action ID; a retry after a lost response is a no-op.
 * Restaurant scope always comes from the authenticated JWT, never from the request body.
 */
exports.syncOffline = async (req, res) => {
  const rid = req.user.restaurant_id;
  const actions = req.body.actions;
  if (!Array.isArray(actions) || actions.length < 1 || actions.length > 200) throw new ApiError(400, 'actions must contain 1 to 200 items');
  const allowed = new Set(['open', 'add_item', 'clear_unsent', 'send_to_kitchen', 'print', 'pay']);
  const syncedIds = [];
  const changedOrderIds = new Set();
  const ticketIds = [];
  const syncedOrders = [];

  await sequelize.transaction(async (t) => {
    for (const action of actions) {
      if (!action || typeof action.id !== 'string' || action.id.length < 1 || action.id.length > 80 || !allowed.has(action.type)) throw new ApiError(400, 'Invalid offline action');
      const previous = await getAction(rid, action.id, t);
      if (previous) {
        syncedIds.push(action.id);
        if (previous.order_id) changedOrderIds.add(previous.order_id);
        if (previous.ticket_id) ticketIds.push(previous.ticket_id);
        continue;
      }

      let order;
      if (action.type === 'open') {
        if (!Number.isInteger(action.table_id)) throw new ApiError(400, 'Invalid table_id in offline open action');
        if (typeof action.client_order_id !== 'string' || action.client_order_id.length < 1 || action.client_order_id.length > 80) throw new ApiError(400, 'Invalid client_order_id in offline open action');
        const table = await DiningTable.findOne({ where: { id: action.table_id, restaurant_id: rid }, transaction: t });
        if (!table) throw new ApiError(404, 'Table not found during offline sync');
        order = await findByClientId(action.client_order_id, rid, t);
        if (order && order.table_id !== table.id) throw new ApiError(409, 'Offline client order ID belongs to another table');
        if (order && order.status !== 'open') {
          throw new ApiError(409, 'This offline bill is already closed. A new bill must use a new client_order_id.');
        }
        if (!order) {
          const existingOpenOrder = await Order.findOne({ where: { restaurant_id: rid, table_id: table.id, status: 'open' }, transaction: t });
          if (existingOpenOrder) throw new ApiError(409, 'This table was opened on another device while offline. Resolve the existing bill before syncing this offline bill.');
        }
        if (!order) {
          const last = await Order.max('bill_no', { where: { restaurant_id: rid }, transaction: t });
          order = await Order.create({ restaurant_id: rid, table_id: table.id, bill_no: (last || 1000) + 1, opened_by: req.user.id, client_order_id: action.client_order_id }, { transaction: t });
        } else if (!order.client_order_id) {
          await order.update({ client_order_id: action.client_order_id }, { transaction: t });
        }
      } else {
        order = await resolveActionOrder(action, rid, t, req.user.id);
        if (action.type === 'add_item') await applyAddItem(order, action, rid, t, true);
        if (action.type === 'clear_unsent') await applyClear(order, t);
        if (action.type === 'send_to_kitchen') {
          const ticketId = await applySend(order, rid, t, action.occurred_at);
          ticketIds.push(ticketId);
          if (action.id) await saveAction(rid, action.id, action.type, order.id, t, ticketId);
        }
        if (action.type === 'print') {
          if (!order.items.length) throw new ApiError(400, 'Cannot sync a print for an empty bill');
          await BillPrint.create({ order_id: order.id, printed_by: req.user.id, printed_at: occurredAt(action.occurred_at) }, { transaction: t });
        }
        if (action.type === 'pay') await applyPay(order, action, rid, t);
      }

      if (action.type !== 'send_to_kitchen') await saveAction(rid, action.id, action.type, order.id, t);
      changedOrderIds.add(order.id);
      syncedIds.push(action.id);
    }
  });

  for (const id of changedOrderIds) {
    const order = await publish(id, rid);
    syncedOrders.push({ id: order.id, client_order_id: order.client_order_id || null, bill_no: order.bill_no, status: order.status });
    if (order.status === 'paid' && order.table_id) emit(rid, 'table:updated', { table_id: order.table_id, status: 'free' });
  }
  for (const id of ticketIds) emit(rid, 'ticket:new', await loadTicket(id, rid));
  res.json({ data: { synced_action_ids: syncedIds, synced_count: syncedIds.length, orders: syncedOrders } });
};

// Header stats: open tables, tickets in kitchen, sales today.
exports.summary = async (req, res) => {
  const rid = req.user.restaurant_id;
  // Dashboard "today" follows India Standard Time, independent of the
  // hosting server's configured timezone. Store timestamps remain UTC.
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const start = new Date(Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate()
  ) - IST_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const paid = await Order.findAll({
    where: {
      restaurant_id: rid,
      status: 'paid',
      paid_at: { [Op.gte]: start, [Op.lt]: end }
    },
    attributes: ['id', 'total', 'payment_method']
  });

  const paymentSales = { cash: 0, card: 0, upi: 0 };
  const paymentCounts = { cash: 0, card: 0, upi: 0 };
  let salesToday = 0;

  for (const order of paid) {
    const amount = Number(order.total) || 0;
    // Older versions defaulted payment to cash. Treat historical NULL
    // values as cash so the migration does not hide previously collected sales.
    const method = ['cash', 'card', 'upi'].includes(order.payment_method)
      ? order.payment_method
      : 'cash';

    salesToday += amount;
    if (method) {
      paymentSales[method] += amount;
      paymentCounts[method] += 1;
    }
  }

  const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

  res.json({
    data: {
      open_tables: await Order.count({
        where: { restaurant_id: rid, status: 'open' }
      }),
      tickets_in_kitchen: await KitchenTicket.count({
        where: { restaurant_id: rid, status: ['new', 'cooking', 'ready'] }
      }),
      orders_paid_today: paid.length,
      sales_today: roundMoney(salesToday),
      payment_sales: {
        cash: roundMoney(paymentSales.cash),
        card: roundMoney(paymentSales.card),
        upi: roundMoney(paymentSales.upi)
      },
      payment_counts: paymentCounts
    }
  });
};
