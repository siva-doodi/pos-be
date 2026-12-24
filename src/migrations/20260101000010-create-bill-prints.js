const make = require('../utils/migrate');
module.exports = make('bill_prints', (S) => ({
  order_id: make.fk(S, 'orders'),
  printed_by: make.fk(S, 'users', true),
  printed_at: { type: S.DATE, allowNull: false, defaultValue: S.literal('CURRENT_TIMESTAMP') }
}), [{ fields: ['order_id'] }]);
