module.exports = (s, D) => s.define('KitchenTicketItem', {
  ticket_id: { type: D.INTEGER, allowNull: false },
  name: { type: D.STRING(150), allowNull: false },
  quantity: { type: D.INTEGER, allowNull: false }
}, { tableName: 'kitchen_ticket_items', underscored: true });
