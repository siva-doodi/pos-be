module.exports = (s, D) => {
  const M = s.define('KitchenTicket', {
    restaurant_id: { type: D.INTEGER, allowNull: false },
    order_id: { type: D.INTEGER, allowNull: false },
    table_id: D.INTEGER,
    status: { type: D.STRING(20), defaultValue: 'new', validate: { isIn: [['new', 'cooking', 'ready', 'done']] } },
    sent_at: { type: D.DATE, defaultValue: D.NOW },
    started_at: D.DATE, ready_at: D.DATE, done_at: D.DATE
  }, { tableName: 'kitchen_tickets', underscored: true });
  M.associate = (m) => {
    M.hasMany(m.KitchenTicketItem, { as: 'items', foreignKey: 'ticket_id' });
    M.belongsTo(m.DiningTable, { as: 'table', foreignKey: 'table_id' });
  };
  return M;
};
