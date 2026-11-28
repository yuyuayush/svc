import { User } from '../models/User.js';

const AVATAR_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#06b6d4',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6',
];

function pickColor(username) {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export async function loginOrRegisterUser(rawName) {
  const username = rawName.toLowerCase().replace(/[^a-z0-9_.-]/g, '_');
  let user = await User.findOne({ username });
  let isNew = false;

  if (!user) {
    user = await User.create({
      username,
      displayName: rawName,
      avatarColor: pickColor(username),
    });
    isNew = true;
  }

  return { user, isNew };
}

export async function listUsers() {
  return User.find().sort({ isOnline: -1, displayName: 1 }).lean();
}

export async function setUserOnlineStatus(userId, isOnline) {
  return User.findByIdAndUpdate(userId, { isOnline, lastSeen: new Date() });
}
