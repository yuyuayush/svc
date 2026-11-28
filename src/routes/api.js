import { Router } from 'express';
import mongoose from 'mongoose';
import { listUsers, loginOrRegisterUser } from '../services/userService.js';
import {
  addMemberToGroup,
  createGroupConversation,
  findOrCreateDirectConversation,
  listUserConversations,
} from '../services/conversationService.js';
import { listConversationMessages } from '../services/messageService.js';
import { ROOMS, SOCKET_EVENTS } from '../socket/events.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  const dbState = mongoose.connection.readyState;
  res.json({
    ok: dbState === 1,
    mongoState: dbState,
    dbName: mongoose.connection.name || null,
  });
});

apiRouter.post('/users/login', async (req, res) => {
  try {
    const rawName = String(req.body?.username || '').trim();
    if (!rawName || rawName.length < 2) {
      return res.status(400).json({ error: 'Username must be at least 2 characters.' });
    }

    const { user, isNew } = await loginOrRegisterUser(rawName);
    if (isNew) {
      req.app.get('io')?.emit(SOCKET_EVENTS.USER_CREATED, user);
    }

    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/users', async (_req, res) => {
  try {
    const users = await listUsers();
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/conversations', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId query param is required.' });
    }

    const conversations = await listUserConversations(userId);
    return res.json({ conversations });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/conversations/direct', async (req, res) => {
  try {
    const { userId, targetUserId } = req.body || {};
    if (!userId || !targetUserId) {
      return res.status(400).json({ error: 'userId and targetUserId are required.' });
    }
    if (userId === targetUserId) {
      return res.status(400).json({ error: 'Cannot start a direct chat with yourself.' });
    }

    const { conversation, isNew } = await findOrCreateDirectConversation(userId, targetUserId);
    if (isNew) {
      const io = req.app.get('io');
      for (const memberId of [userId, targetUserId]) {
        io?.to(ROOMS.user(memberId)).emit(SOCKET_EVENTS.CONVERSATION_NEW, conversation);
      }
    }

    return res.json({ conversation });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/conversations/group', async (req, res) => {
  try {
    const { name, description = '', memberIds = [], createdBy } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Group name is required.' });
    }
    if (!createdBy) {
      return res.status(400).json({ error: 'createdBy is required.' });
    }

    const { conversation, memberIds: uniqueMembers } = await createGroupConversation({
      name,
      description,
      memberIds,
      createdBy,
    });

    const io = req.app.get('io');
    for (const memberId of uniqueMembers) {
      io?.to(ROOMS.user(memberId)).emit(SOCKET_EVENTS.CONVERSATION_NEW, conversation);
    }

    return res.status(201).json({ conversation });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/conversations/:id/members', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, addedByName = 'Someone' } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'userId is required.' });
    }

    const result = await addMemberToGroup(id, userId, addedByName);
    if (result.notFound) {
      return res.status(404).json({ error: 'Group conversation not found.' });
    }

    if (result.added && result.systemMsg) {
      const io = req.app.get('io');
      io?.to(ROOMS.chat(id)).emit(SOCKET_EVENTS.MESSAGE_NEW, result.systemMsg);
      io?.to(ROOMS.chat(id)).emit(SOCKET_EVENTS.CONVERSATION_UPDATED, result.conversation);
      io?.to(ROOMS.user(userId)).emit(SOCKET_EVENTS.CONVERSATION_NEW, result.conversation);
    }

    return res.json({ conversation: result.conversation });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/conversations/:id/messages', async (req, res) => {
  try {
    const messages = await listConversationMessages(req.params.id);
    return res.json({ messages });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
