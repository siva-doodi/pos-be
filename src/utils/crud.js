// Generic tenant-scoped CRUD: every query is filtered by the logged-in user's restaurant_id.
const ApiError = require('./ApiError');
module.exports = (Model, { fields, order = [['id', 'ASC']], include, label = 'Record' }) => {
  const pick = (body) => Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  const find = async (req) => {
    const row = await Model.findOne({ where: { id: req.params.id, restaurant_id: req.user.restaurant_id }, include });
    if (!row) throw new ApiError(404, `${label} not found`);
    return row;
  };
  return {
    find,
    list: async (req, res) => res.json({ data: await Model.findAll({ where: { restaurant_id: req.user.restaurant_id }, order, include }) }),
    get: async (req, res) => res.json({ data: await find(req) }),
    create: async (req, res) => res.status(201).json({ data: await Model.create({ ...pick(req.body), restaurant_id: req.user.restaurant_id }) }),
    update: async (req, res) => { const row = await find(req); await row.update(pick(req.body)); res.json({ data: row }); },
    remove: async (req, res) => { const row = await find(req); await row.destroy(); res.json({ data: { id: row.id, deleted: true } }); }
  };
};
