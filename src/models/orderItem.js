module.exports = (s, D) => s.define('OrderItem', {
  order_id: { type: D.INTEGER, allowNull: false },
  menu_item_id: D.INTEGER,
  name: { type: D.STRING(150), allowNull: false },
  unit_price: { type: D.DECIMAL(10, 2), allowNull: false, get() { return Number(this.getDataValue('unit_price')); } },
  quantity: { type: D.INTEGER, defaultValue: 1 },
  sent_qty: { type: D.INTEGER, defaultValue: 0 }
}, { tableName: 'order_items', underscored: true });
