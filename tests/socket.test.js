import test from 'node:test';
import assert from 'node:assert/strict';
import { presenceStore } from '../src/socket/presenceStore.js';
import { socketAuthMiddleware } from '../src/socket/middleware/authMiddleware.js';
import { ROOMS, SOCKET_EVENTS } from '../src/socket/events.js';

test('presenceStore handles multi-tab connections per user', () => {
  const userId = 'user-test-1';

  // First tab connects -> user just came online
  assert.equal(presenceStore.add(userId, 'sock-1'), true);
  assert.equal(presenceStore.add(userId, 'sock-2'), false);
  assert.ok(presenceStore.getOnlineUserIds().includes(userId));

  // First tab closes -> user is still online via sock-2
  assert.equal(presenceStore.remove(userId, 'sock-1'), false);
  assert.ok(presenceStore.getOnlineUserIds().includes(userId));

  // Last tab closes -> user goes offline
  assert.equal(presenceStore.remove(userId, 'sock-2'), true);
  assert.ok(!presenceStore.getOnlineUserIds().includes(userId));
});

test('socketAuthMiddleware rejects missing handshake auth', () => {
  const socket = { handshake: { auth: {} }, data: {} };
  let error = null;

  socketAuthMiddleware(socket, (err) => {
    error = err;
  });

  assert.ok(error instanceof Error);
  assert.match(error.message, /Unauthorized/);
});

test('socketAuthMiddleware attaches userId, username, displayName to socket.data', () => {
  const socket = {
    handshake: { auth: { userId: 'u1', username: 'alice', displayName: 'Alice' } },
    data: {},
  };
  let error = null;

  socketAuthMiddleware(socket, (err) => {
    error = err || null;
  });

  assert.equal(error, null);
  assert.equal(socket.data.userId, 'u1');
  assert.equal(socket.data.username, 'alice');
  assert.equal(socket.data.displayName, 'Alice');
});

test('ROOMS helpers prefix user and chat rooms without collision', () => {
  assert.equal(ROOMS.user('123'), 'user:123');
  assert.equal(ROOMS.chat('123'), 'room:123');
  assert.equal(SOCKET_EVENTS.MESSAGE_SEND, 'message:send');
});
