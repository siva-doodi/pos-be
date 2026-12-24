const make = require('../utils/migrate');
module.exports = make('menu_items', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  category_id: make.fk(S, 'categories', true),
  name: { type: S.STRING(150), allowNull: false },
  description: S.STRING(255),
  price: { type: S.DECIMAL(10, 2), allowNull: false },
  is_veg: { type: S.BOOLEAN, allowNull: false, defaultValue: true },
  is_available: { type: S.BOOLEAN, allowNull: false, defaultValue: true },
  sort_order: { type: S.INTEGER, allowNull: false, defaultValue: 0 }
}), [{ fields: ['restaurant_id'] }, { fields: ['category_id'] }]);
