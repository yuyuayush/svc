import { ROOMS, SOCKET_EVENTS } from '../events.js';

export function registerTypingHandlers(_io, socket) {
  const { userId, displayName } = socket.data;

  socket.on(SOCKET_EVENTS.TYPING_START, ({ conversationId } = {}) => {
    if (!conversationId) return;
    socket.to(ROOMS.chat(conversationId)).emit(SOCKET_EVENTS.TYPING_UPDATE, {
      conversationId,
      userId,
      displayName,
      isTyping: true,
    });
  });

  socket.on(SOCKET_EVENTS.TYPING_STOP, ({ conversationId } = {}) => {
    if (!conversationId) return;
    socket.to(ROOMS.chat(conversationId)).emit(SOCKET_EVENTS.TYPING_UPDATE, {
      conversationId,
      userId,
      displayName,
      isTyping: false,
    });
  });
}
