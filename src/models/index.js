const fs = require('fs');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');
require('dotenv').config();
const cfg = require('../config/config')[process.env.NODE_ENV || 'development'];
const sequelize = new Sequelize(cfg.database, cfg.username, cfg.password, cfg);
const db = {};
fs.readdirSync(__dirname)
  .filter((f) => f.endsWith('.js') && f !== 'index.js')
  .forEach((f) => { const m = require(path.join(__dirname, f))(sequelize, DataTypes); db[m.name] = m; });
Object.values(db).forEach((m) => m.associate && m.associate(db));
db.sequelize = sequelize;
module.exports = db;
