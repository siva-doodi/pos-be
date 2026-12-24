const make = require('../utils/migrate');
module.exports = make('users', (S) => ({
  restaurant_id: make.fk(S, 'restaurants'),
  name: { type: S.STRING(100), allowNull: false },
  email: { type: S.STRING(150), allowNull: false, unique: true },
  password_hash: { type: S.STRING(100), allowNull: false },
  role: { type: S.STRING(20), allowNull: false, defaultValue: 'owner' }, // owner | cashier | kitchen
  is_active: { type: S.BOOLEAN, allowNull: false, defaultValue: true }
}), [{ fields: ['restaurant_id'] }]);