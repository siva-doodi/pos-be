const make = require('../utils/migrate');
module.exports = make('categories', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  name: { type: S.STRING(100), allowNull: false },
  sort_order: { type: S.INTEGER, allowNull: false, defaultValue: 0 }
}), [{ fields: ['restaurant_id', 'name'], unique: true }]);
