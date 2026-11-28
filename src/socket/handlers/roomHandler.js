import { ROOMS, SOCKET_EVENTS } from '../events.js';

export function registerRoomHandlers(io, socket) {
  const { userId, displayName } = socket.data;

  socket.on(SOCKET_EVENTS.ROOM_JOIN, async (conversationId, callback) => {
    if (!conversationId) {
      if (typeof callback === 'function') callback({ ok: false, error: 'conversationId required' });
      return;
    }

    const roomName = ROOMS.chat(conversationId);
    await socket.join(roomName);

    // Inspect active sockets in this room using Socket.IO's fetchSockets()
    const socketsInRoom = await io.in(roomName).fetchSockets();

    socket.to(roomName).emit(SOCKET_EVENTS.ROOM_USER_JOINED, {
      conversationId,
      userId,
      displayName,
    });

    if (typeof callback === 'function') {
      callback({ ok: true, room: roomName, activeSockets: socketsInRoom.length });
    }
  });

  socket.on(SOCKET_EVENTS.ROOM_LEAVE, async (conversationId) => {
    if (!conversationId) return;
    await socket.leave(ROOMS.chat(conversationId));
  });
}
