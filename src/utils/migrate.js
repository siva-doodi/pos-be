// Helper to keep migrations short: adds id, created_at, updated_at and indexes.
const make = (table, cols, indexes = []) => ({
  async up(q, S) {
    await q.createTable(table, {
      id: { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      ...cols(S),
      created_at: { type: S.DATE, allowNull: false, defaultValue: S.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: S.DATE, allowNull: false, defaultValue: S.literal('CURRENT_TIMESTAMP') }
    });
    for (const i of indexes) await q.addIndex(table, i.fields, { unique: !!i.unique, name: `${table}_${i.fields.join('_')}` });
  },
  async down(q) { await q.dropTable(table); }
});
make.fk = (S, table, nullable = false) => ({
  type: S.INTEGER, allowNull: nullable,
  references: { model: table, key: 'id' }, onDelete: nullable ? 'SET NULL' : 'CASCADE'
});
module.exports = make;
