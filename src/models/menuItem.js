module.exports = (s, D) => {
  const M = s.define('MenuItem', {
    restaurant_id: { type: D.INTEGER, allowNull: false },
    category_id: D.INTEGER,
    name: { type: D.STRING(150), allowNull: false },
    description: D.STRING(255),
    price: { type: D.DECIMAL(10, 2), allowNull: false, validate: { min: 0 }, get() { return Number(this.getDataValue('price')); } },
    is_veg: { type: D.BOOLEAN, defaultValue: true },
    is_available: { type: D.BOOLEAN, defaultValue: true },
    sort_order: { type: D.INTEGER, defaultValue: 0 }
  }, { tableName: 'menu_items', underscored: true });
  M.associate = (m) => M.belongsTo(m.Category, { foreignKey: 'category_id', as: 'category' });
  return M;
};
