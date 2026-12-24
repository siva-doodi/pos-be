exports.notFound = (req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
exports.errorHandler = (err, req, res, next) => { // eslint-disable-line
  if (err.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'Already exists (duplicate value)' });
  if (err.name === 'SequelizeValidationError') return res.status(422).json({ error: err.errors.map((e) => e.message).join(', ') });
  if (err.name === 'SequelizeForeignKeyConstraintError') return res.status(409).json({ error: 'Related records exist or reference is invalid' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
};
