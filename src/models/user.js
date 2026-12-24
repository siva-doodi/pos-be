module.exports = (s, D) => {
  const M = s.define('User', {
    restaurant_id: { type: D.INTEGER, allowNull: false },
    name: { type: D.STRING(100), allowNull: false },
    email: { type: D.STRING(150), allowNull: false, unique: true, validate: { isEmail: true } },
    password_hash: { type: D.STRING(100), allowNull: false },
    role: { type: D.STRING(20), defaultValue: 'owner', validate: { isIn: [['owner', 'cashier', 'kitchen']] } },
    is_active: { type: D.BOOLEAN, defaultValue: true }
  }, { tableName: 'users', underscored: true, defaultScope: { attributes: { exclude: ['password_hash'] } }, scopes: { withPassword: {} } });
  M.associate = (m) => M.belongsTo(m.Restaurant, { foreignKey: 'restaurant_id' });
  return M;
};
