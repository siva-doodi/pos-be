require('dotenv').config();
if (!process.env.JWT_SECRET) { console.error('JWT_SECRET is missing. Copy .env.example to .env'); process.exit(1); }
const http = require('http');
const app = require('./app');
const { sequelize } = require('./models');
const socket = require('./config/socket');

const port = process.env.PORT || 4000;
const server = http.createServer(app);
socket.init(server);
sequelize.authenticate()
  .then(() => server.listen(port, () => console.log(`POS API running on http://localhost:${port}  |  Swagger: http://localhost:${port}/api-docs`)))
  .catch((e) => { console.error('Database connection failed:', e.message); process.exit(1); });
