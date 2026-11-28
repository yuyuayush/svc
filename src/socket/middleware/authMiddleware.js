/**
 * Socket.IO handshake authentication middleware (`io.use`).
 * Validates `socket.handshake.auth` before the connection is accepted
 * and populates `socket.data` for downstream handlers.
 */
export function socketAuthMiddleware(socket, next) {
  const { userId, username, displayName } = socket.handshake.auth || {};
  if (!userId || !username) {
    return next(new Error('Unauthorized: userId and username are required in handshake auth'));
  }

  socket.data.userId = String(userId);
  socket.data.username = String(username);
  socket.data.displayName = String(displayName || username);
  return next();
}
