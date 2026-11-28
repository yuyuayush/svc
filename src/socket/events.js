/**
 * Single source of truth for all Socket.IO event names and room prefixes.
 * Prevents magic-string typos across handlers and REST routes.
 */
export const SOCKET_EVENTS = {
  // Room lifecycle
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',
  ROOM_USER_JOINED: 'room:user_joined',

  // Messaging & receipts
  MESSAGE_SEND: 'message:send',
  MESSAGE_NEW: 'message:new',
  MESSAGE_READ: 'message:read',
  MESSAGE_READ_RECEIPT: 'message:read_receipt',

  // Typing indicators
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  TYPING_UPDATE: 'typing:update',

  // Presence & entity sync
  PRESENCE_UPDATE: 'presence:update',
  USER_CREATED: 'user:created',
  CONVERSATION_NEW: 'conversation:new',
  CONVERSATION_UPDATED: 'conversation:updated',
};

export const ROOMS = {
  user: (userId) => `user:${userId}`,
  chat: (conversationId) => `room:${conversationId}`,
};
