const jwt = require('jsonwebtoken');
let io = null;
exports.init = (server) => {
  const { Server } = require('socket.io');
  io = new Server(server, { cors: { origin: process.env.CORS_ORIGIN || '*' } });
  io.use((socket, next) => {
    try {
      const u = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      socket.data.user = u;
      next();
    } catch (e) { next(new Error('unauthorized')); }
  });
  io.on('connection', (socket) => socket.join(`restaurant:${socket.data.user.restaurant_id}`));
  return io;
};
// Events: order:updated, ticket:new, ticket:updated, table:updated
exports.emit = (restaurantId, event, payload) => { if (io) io.to(`restaurant:${restaurantId}`).emit(event, payload); };
