module.exports = (s, D) => s.define('BillPrint', {
  order_id: { type: D.INTEGER, allowNull: false },
  printed_by: D.INTEGER,
  printed_at: { type: D.DATE, defaultValue: D.NOW }
}, { tableName: 'bill_prints', underscored: true });
