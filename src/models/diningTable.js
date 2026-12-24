module.exports = (s, D) => s.define('DiningTable', {
  restaurant_id: { type: D.INTEGER, allowNull: false },
  name: { type: D.STRING(50), allowNull: false },
  seats: { type: D.INTEGER, defaultValue: 4 },
  status: { type: D.STRING(20), defaultValue: 'free', validate: { isIn: [['free', 'occupied']] } }
}, { tableName: 'dining_tables', underscored: true });
