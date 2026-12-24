const make = require('../utils/migrate');
module.exports = make('kitchen_ticket_items', (S) => ({
  ticket_id: make.fk(S, 'kitchen_tickets'),
  name: { type: S.STRING(150), allowNull: false },
  quantity: { type: S.INTEGER, allowNull: false }
}), [{ fields: ['ticket_id'] }]);
