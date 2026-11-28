import { createChatMessage, markMessagesAsRead } from '../../services/messageService.js';
import { ROOMS, SOCKET_EVENTS } from '../events.js';

export function registerMessageHandlers(io, socket) {
  const { userId, displayName } = socket.data;

  socket.on(SOCKET_EVENTS.MESSAGE_SEND, async (payload, callback) => {
    try {
      const { conversationId, text } = payload || {};
      const trimmed = String(text || '').trim();

      if (!conversationId || !trimmed) {
        if (typeof callback === 'function') {
          callback({ ok: false, error: 'conversationId and non-empty text are required.' });
        }
        return;
      }

      const { message, updatedConversation } = await createChatMessage({
        conversationId,
        senderId: userId,
        senderName: displayName,
        text: trimmed,
      });

      io.to(ROOMS.chat(conversationId)).emit(SOCKET_EVENTS.MESSAGE_NEW, message);

      if (updatedConversation) {
        for (const member of updatedConversation.members) {
          io.to(ROOMS.user(member._id)).emit(
            SOCKET_EVENTS.CONVERSATION_UPDATED,
            updatedConversation
          );
        }
      }

      if (typeof callback === 'function') {
        callback({ ok: true, message });
      }
    } catch (err) {
      console.error('[Socket.IO] message:send error:', err);
      if (typeof callback === 'function') {
        callback({ ok: false, error: err.message });
      }
    }
  });

  socket.on(SOCKET_EVENTS.MESSAGE_READ, async ({ conversationId } = {}) => {
    if (!conversationId) return;
    await markMessagesAsRead(conversationId, userId);
    socket.to(ROOMS.chat(conversationId)).emit(SOCKET_EVENTS.MESSAGE_READ_RECEIPT, {
      conversationId,
      userId,
    });
  });
}
