const make = require('../utils/migrate');
module.exports = make('dining_tables', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  name: { type: S.STRING(50), allowNull: false },
  seats: { type: S.INTEGER, allowNull: false, defaultValue: 4 },
  status: { type: S.STRING(20), allowNull: false, defaultValue: 'free' } // free | occupied
}), [{ fields: ['restaurant_id', 'name'], unique: true }]);
