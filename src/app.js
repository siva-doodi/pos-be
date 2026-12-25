require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const spec = require('./config/swagger');
const { sequelize } = require('./models');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
// Database health check
app.get('/health/db', async (req, res) => {
  try {
    await sequelize.authenticate();

    return res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
  } catch (error) {
    console.error('Database health check failed:', error.message);

    return res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: error.message,
    });
  }
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec, { swaggerOptions: { persistAuthorization: true } }));
app.get('/api-docs.json', (req, res) => res.json(spec));
app.use('/api', require('./routes'));
app.use(notFound);
app.use(errorHandler);
module.exports = app;
