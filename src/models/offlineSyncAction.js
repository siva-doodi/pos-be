module.exports = (s, D) => s.define('OfflineSyncAction', {
  restaurant_id: { type: D.INTEGER, allowNull: false },
  action_id: { type: D.STRING(80), allowNull: false },
  action_type: { type: D.STRING(32), allowNull: false },
  order_id: { type: D.INTEGER, allowNull: true },
  ticket_id: { type: D.INTEGER, allowNull: true }
}, { tableName: 'offline_sync_actions', underscored: true });
