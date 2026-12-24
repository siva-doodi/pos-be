const make = require('../utils/migrate');
module.exports = make('order_items', (S) => ({
  order_id: make.fk(S, 'orders'),
  menu_item_id: make.fk(S, 'menu_items', true),
  name: { type: S.STRING(150), allowNull: false },
  unit_price: { type: S.DECIMAL(10, 2), allowNull: false },
  quantity: { type: S.INTEGER, allowNull: false, defaultValue: 1 },
  sent_qty: { type: S.INTEGER, allowNull: false, defaultValue: 0 } // how many already sent to kitchen
}), [{ fields: ['order_id'] }]);
