import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';

const MEMBER_FIELDS = 'username displayName avatarColor isOnline lastSeen';

export async function createChatMessage({ conversationId, senderId, senderName, text }) {
  const message = await Message.create({
    conversationId,
    senderId,
    senderName,
    text,
    type: 'text',
    readBy: [senderId],
  });

  const updatedConversation = await Conversation.findByIdAndUpdate(
    conversationId,
    {
      lastMessage: {
        text,
        senderName,
        createdAt: message.createdAt,
      },
    },
    { new: true }
  ).populate('members', MEMBER_FIELDS);

  return { message, updatedConversation };
}

export async function markMessagesAsRead(conversationId, userId) {
  return Message.updateMany(
    { conversationId, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );
}

export async function listConversationMessages(conversationId, limit = 200) {
  return Message.find({ conversationId }).sort({ createdAt: 1 }).limit(limit).lean();
}
