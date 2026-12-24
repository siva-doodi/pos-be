const make = require('../utils/migrate');
module.exports = make('orders', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  table_id: make.fk(S, 'dining_tables', true),
  bill_no: { type: S.INTEGER, allowNull: false },
  status: { type: S.STRING(20), allowNull: false, defaultValue: 'open' }, // open | paid | cancelled
  subtotal: { type: S.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  total: { type: S.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  payment_method: S.STRING(20),
  opened_by: make.fk(S, 'users', true),
  paid_at: S.DATE
}), [{ fields: ['restaurant_id', 'status'] }, { fields: ['restaurant_id', 'bill_no'], unique: true }]);
