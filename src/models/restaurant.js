module.exports = (s, D) => {
  const M = s.define('Restaurant', {
    name: { type: D.STRING(150), allowNull: false },
    slug: { type: D.STRING(180), allowNull: false, unique: true },
    phone: D.STRING(30), address: D.STRING(255), location: D.STRING(150), gst_number: D.STRING(20), receipt_footer: D.STRING(250), receipt_paper_width: { type: D.STRING(5), defaultValue: '80mm' },
    currency: { type: D.STRING(8), defaultValue: 'INR' }
  }, { tableName: 'restaurants', underscored: true });
  M.associate = (m) => {
    ['User', 'Category', 'MenuItem', 'DiningTable', 'Order'].forEach((n) => M.hasMany(m[n], { foreignKey: 'restaurant_id' }));
  };
  return M;
};
