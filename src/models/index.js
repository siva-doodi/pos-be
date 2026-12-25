
const fs = require('fs');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');
const mysql = require('mysql2');

require('dotenv').config();

const config = require('../config/config');
const env = process.env.NODE_ENV || 'development';
const cfg = config[env];

if (!cfg) {
    throw new Error(`Sequelize configuration not found for: ${env}`);
}

const sequelize = new Sequelize(
    cfg.database,
    cfg.username,
    cfg.password,
    {
        ...cfg,
        dialect: 'mysql',
        dialectModule: mysql,
        host: cfg.host || process.env.DB_HOST,
        port: Number(cfg.port || process.env.DB_PORT || 3306),
        logging: false,
    }
);

const db = {};

fs.readdirSync(__dirname)
    .filter(
        (file) =>
            file.endsWith('.js') &&
            file !== 'index.js'
    )
    .forEach((file) => {
        const model = require(path.join(__dirname, file))(
            sequelize,
            DataTypes
        );

        db[model.name] = model;
    });

Object.values(db).forEach((model) => {
    if (model.associate) {
        model.associate(db);
    }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
