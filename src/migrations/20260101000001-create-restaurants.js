const make = require('../utils/migrate');
module.exports = make('restaurants', (S) => ({
  name: { type: S.STRING(150), allowNull: false },
  slug: { type: S.STRING(180), allowNull: false, unique: true },
  phone: S.STRING(30),
  address: S.STRING(255),
  currency: { type: S.STRING(8), allowNull: false, defaultValue: 'INR' }
}));
