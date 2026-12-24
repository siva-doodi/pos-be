module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('orders', 'client_order_id', {
      type: Sequelize.STRING(80), allowNull: true
    });
    await queryInterface.addIndex('orders', ['restaurant_id', 'client_order_id'], {
      unique: true, name: 'orders_restaurant_client_order_unique'
    });
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('orders', 'orders_restaurant_client_order_unique');
    await queryInterface.removeColumn('orders', 'client_order_id');
  }
};
