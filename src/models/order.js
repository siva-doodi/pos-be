const money = (f) => ({ type: require('sequelize').DataTypes.DECIMAL(10, 2), defaultValue: 0, get() { return Number(this.getDataValue(f)); } });
module.exports = (s, D) => {
  const M = s.define('Order', {
    restaurant_id: { type: D.INTEGER, allowNull: false },
    table_id: D.INTEGER,
    bill_no: { type: D.INTEGER, allowNull: false },
    // Stable client-generated ID makes offline order creation safe to retry.
    client_order_id: { type: D.STRING(80), allowNull: true },
    status: { type: D.STRING(20), defaultValue: 'open', validate: { isIn: [['open', 'paid', 'cancelled']] } },
    subtotal: money('subtotal'),
    total: money('total'),
    payment_method: D.STRING(20),
    opened_by: D.INTEGER,
    paid_at: D.DATE
  }, { tableName: 'orders', underscored: true });
  M.associate = (m) => {
    M.hasMany(m.OrderItem, { as: 'items', foreignKey: 'order_id' });
    M.belongsTo(m.DiningTable, { as: 'table', foreignKey: 'table_id' });
    M.hasMany(m.KitchenTicket, { foreignKey: 'order_id' });
    M.hasMany(m.BillPrint, { foreignKey: 'order_id' });
  };
  return M;
};
