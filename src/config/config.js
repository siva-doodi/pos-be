

require('dotenv').config();
 
const base = {

  username: process.env.DB_USER || 'root',

  password: process.env.DB_PASS || 'root',

  database: process.env.DB_NAME || 'pos_db',

  host: process.env.DB_HOST || 'localhost',

  port: process.env.DB_PORT || 3306,

  dialect: process.env.DB_DIALECT || 'mysql',
 
  dialectOptions: {

    ssl: process.env.DB_SSL === 'true'

      ? {

          rejectUnauthorized: true,

        }

      : undefined,
 
    // Enable only when TLS is not configured.

    // Prefer TLS for production.

    ...(process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'

      ? { allowPublicKeyRetrieval: true }

      : {}),

  },
 
  logging: false,

};
 
module.exports = {

  development: base,

  test: {

    ...base,

    database: base.database + '_test',

  },

  production: base,

};

 