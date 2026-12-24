module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('restaurants', 'location', { type: Sequelize.STRING(150), allowNull: true });
    await queryInterface.addColumn('restaurants', 'gst_number', { type: Sequelize.STRING(20), allowNull: true });
    await queryInterface.addColumn('restaurants', 'receipt_footer', { type: Sequelize.STRING(250), allowNull: true });
    await queryInterface.addColumn('restaurants', 'receipt_paper_width', { type: Sequelize.STRING(5), allowNull: false, defaultValue: '80mm' });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('restaurants', 'receipt_paper_width');
    await queryInterface.removeColumn('restaurants', 'receipt_footer');
    await queryInterface.removeColumn('restaurants', 'gst_number');
    await queryInterface.removeColumn('restaurants', 'location');
  }
};
