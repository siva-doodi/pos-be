const make = require('../utils/migrate');
module.exports = make('kitchen_tickets', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  order_id: make.fk(S, 'orders'),
  table_id: make.fk(S, 'dining_tables', true),
  status: { type: S.STRING(20), allowNull: false, defaultValue: 'new' }, // new | cooking | ready | done
  sent_at: { type: S.DATE, allowNull: false, defaultValue: S.literal('CURRENT_TIMESTAMP') },
  started_at: S.DATE,
  ready_at: S.DATE,
  done_at: S.DATE
}), [{ fields: ['restaurant_id', 'status'] }]);
