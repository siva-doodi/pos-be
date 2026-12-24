
const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');
const fs = require('fs');

const routesDirectory = path.resolve(__dirname, '../routes');
const routesPattern = path
  .join(routesDirectory, '*.js')
  .replace(/\\/g, '/');

console.log('Swagger routes directory:', routesDirectory);
console.log('Swagger scanning pattern:', routesPattern);
console.log('Routes directory exists:', fs.existsSync(routesDirectory));

const options = {
  failOnErrors: true,

  definition: {
    openapi: '3.0.3',

    info: {
      title: 'Restaurant POS API',
      version: '1.0.0',
      description:
        'Multi-restaurant POS: tables, menu, bills, kitchen tickets and printing. Click Authorize and paste the token from /api/auth/login.',
    },

    servers: [
      {
        url: '/',
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },

      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
            },
          },
        },
      },
    },

    security: [
      {
        bearerAuth: [],
      },
    ],
  },

  apis: [routesPattern],
};

const swaggerSpec = swaggerJsdoc(options);

const paths = Object.keys(swaggerSpec.paths || {});

console.log('Swagger API count:', paths.length);
console.log('Swagger API paths:', paths);

if (paths.length === 0) {
  throw new Error('Swagger found no API documentation. Check your @openapi annotations.');
}

module.exports = swaggerSpec;
