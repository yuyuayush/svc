import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';

const MEMBER_FIELDS = 'username displayName avatarColor isOnline lastSeen';

export async function listUserConversations(userId) {
  return Conversation.find({ members: userId })
    .populate('members', MEMBER_FIELDS)
    .sort({ updatedAt: -1 })
    .lean();
}

export async function findOrCreateDirectConversation(userId, targetUserId) {
  const directKey = [String(userId), String(targetUserId)].sort().join('_');
  let conversation = await Conversation.findOne({ directKey }).populate(
    'members',
    MEMBER_FIELDS
  );
  let isNew = false;

  if (!conversation) {
    const created = await Conversation.create({
      type: 'direct',
      directKey,
      members: [userId, targetUserId],
      createdBy: userId,
    });

    conversation = await Conversation.findById(created._id).populate(
      'members',
      MEMBER_FIELDS
    );
    isNew = true;
  }

  return { conversation, isNew };
}

export async function createGroupConversation({ name, description = '', memberIds = [], createdBy }) {
  const uniqueMembers = Array.from(new Set([String(createdBy), ...memberIds.map(String)]));

  const created = await Conversation.create({
    type: 'group',
    name: String(name).trim(),
    description: String(description).trim(),
    members: uniqueMembers,
    createdBy,
  });

  const creator = await User.findById(createdBy).lean();
  const systemMsg = await Message.create({
    conversationId: created._id,
    senderId: createdBy,
    senderName: creator?.displayName || 'System',
    text: `${creator?.displayName || 'Someone'} created group "${created.name}"`,
    type: 'system',
    readBy: [createdBy],
  });

  await Conversation.findByIdAndUpdate(created._id, {
    lastMessage: {
      text: systemMsg.text,
      senderName: systemMsg.senderName,
      createdAt: systemMsg.createdAt,
    },
  });

  const conversation = await Conversation.findById(created._id).populate(
    'members',
    MEMBER_FIELDS
  );

  return { conversation, memberIds: uniqueMembers };
}

export async function addMemberToGroup(conversationId, userId, addedByName = 'Someone') {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation || conversation.type !== 'group') {
    return { notFound: true };
  }

  const alreadyMember = conversation.members.some((m) => String(m) === String(userId));
  let systemMsg = null;

  if (!alreadyMember) {
    conversation.members.push(userId);
    const addedUser = await User.findById(userId).lean();

    systemMsg = await Message.create({
      conversationId,
      senderName: 'System',
      text: `${addedByName} added ${addedUser?.displayName || 'a user'} to the group`,
      type: 'system',
    });

    conversation.lastMessage = {
      text: systemMsg.text,
      senderName: 'System',
      createdAt: systemMsg.createdAt,
    };
    await conversation.save();
  }

  const populated = await Conversation.findById(conversationId).populate(
    'members',
    MEMBER_FIELDS
  );

  return { conversation: populated, systemMsg, added: !alreadyMember };
}
