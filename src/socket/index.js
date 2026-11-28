import { Server } from 'socket.io';
import { setUserOnlineStatus } from '../services/userService.js';
import { ROOMS, SOCKET_EVENTS } from './events.js';
import { presenceStore } from './presenceStore.js';
import { socketAuthMiddleware } from './middleware/authMiddleware.js';
import { registerRoomHandlers } from './handlers/roomHandler.js';
import { registerMessageHandlers } from './handlers/messageHandler.js';
import { registerTypingHandlers } from './handlers/typingHandler.js';

/**
 * Initializes and configures the Socket.IO server:
 * - CORS + Connection State Recovery
 * - Handshake authentication middleware
 * - Personal user rooms + presence tracking
 * - Modular domain event handlers (decoupled from MongoDB models)
 */
export function initSocketServer(httpServer, { clientOrigin }) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    connectionStateRecovery: {
      maxDisconnectionDuration: 2 * 60 * 1000,
      skipMiddlewares: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on('connection', async (socket) => {
    const { userId, displayName } = socket.data;
    console.log(
      `[Socket.IO] Connected: ${displayName} (${socket.id}) recovered=${socket.recovered}`
    );

    await socket.join(ROOMS.user(userId));

    const becameOnline = presenceStore.add(userId, socket.id);
    if (becameOnline) {
      await setUserOnlineStatus(userId, true);
    }
    io.emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
      userId,
      isOnline: true,
      onlineUserIds: presenceStore.getOnlineUserIds(),
    });

    registerRoomHandlers(io, socket);
    registerMessageHandlers(io, socket);
    registerTypingHandlers(io, socket);

    socket.on('disconnect', async (reason) => {
      console.log(`[Socket.IO] Disconnected: ${displayName} (${socket.id}) - ${reason}`);
      const wentOffline = presenceStore.remove(userId, socket.id);
      if (wentOffline) {
        await setUserOnlineStatus(userId, false);
        io.emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
          userId,
          isOnline: false,
          onlineUserIds: presenceStore.getOnlineUserIds(),
        });
      }
    });
  });

  return io;
}
