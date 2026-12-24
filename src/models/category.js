module.exports = (s, D) => {
  const M = s.define('Category', {
    restaurant_id: { type: D.INTEGER, allowNull: false },
    name: { type: D.STRING(100), allowNull: false },
    sort_order: { type: D.INTEGER, defaultValue: 0 }
  }, { tableName: 'categories', underscored: true });
  M.associate = (m) => M.hasMany(m.MenuItem, { foreignKey: 'category_id', as: 'items' });
  return M;
};
