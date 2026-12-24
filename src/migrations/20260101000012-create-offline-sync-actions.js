const make = require('../utils/migrate');
module.exports = make('offline_sync_actions', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  action_id: { type: S.STRING(80), allowNull: false },
  action_type: { type: S.STRING(32), allowNull: false },
  order_id: make.fk(S, 'orders', true),
  ticket_id: make.fk(S, 'kitchen_tickets', true)
}), [{ fields: ['restaurant_id', 'action_id'], unique: true }, { fields: ['restaurant_id', 'order_id'] }]);
