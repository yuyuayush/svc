/**
 * In-memory presence store mapping userId -> Set<socketId>.
 * Handles multi-tab connections cleanly; in multi-instance deployments
 * this can be backed by Redis without changing callers.
 */
class PresenceStore {
  constructor() {
    this.userSockets = new Map();
  }

  add(userId, socketId) {
    const key = String(userId);
    if (!this.userSockets.has(key)) {
      this.userSockets.set(key, new Set());
    }
    this.userSockets.get(key).add(socketId);
    return this.userSockets.get(key).size === 1; // true if user just came online
  }

  remove(userId, socketId) {
    const key = String(userId);
    const sockets = this.userSockets.get(key);
    if (!sockets) return false;

    sockets.delete(socketId);
    if (sockets.size === 0) {
      this.userSockets.delete(key);
      return true; // true if user's last tab disconnected
    }
    return false;
  }

  getOnlineUserIds() {
    return Array.from(this.userSockets.keys());
  }
}

export const presenceStore = new PresenceStore();
