const { Category } = require('../models');
module.exports = require('../utils/crud')(Category, { fields: ['name', 'sort_order'], order: [['sort_order', 'ASC'], ['id', 'ASC']], label: 'Category' });
