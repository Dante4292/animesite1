import test from 'node:test';
import assert from 'node:assert/strict';
import { t } from '../js/i18n/index.js';
import {
  COMMUNITY_USERS,
  SELF_USER_ID,
  acceptFriendRequest,
  addGroupMember,
  banGroupMember,
  blockUser,
  canReceiveFriendRequest,
  canUserMessage,
  cancelOutgoingFriendRequest,
  createDefaultPeopleState,
  createGroupChat,
  declineFriendRequest,
  deleteDirectChat,
  deleteGroupChat,
  getAcceptedFriendsForStats,
  getChatsForAccount,
  kickGroupMember,
  leaveGroupChat,
  openOrCreateDirectChat,
  receiveFriendRequest,
  removeFriend,
  renameGroupChat,
  searchPeople,
  sendChatMessage,
  sendFriendRequest,
  unbanGroupMember,
  unblockUser,
  updateGroupChatAvatar,
} from '../js/people/peopleStore.js';
import {
  PRIMARY_ACCOUNT_ID,
  createDefaultAccounts,
  getAccountProfile,
  isLocalAccountId,
  normalizeAccountId,
  updateAccountProfile,
} from '../js/people/accountsStore.js';

test('peopleStore starts completely clean with zero seeded/mock users and safely rejects unknown user IDs', () => {
  assert.equal(COMMUNITY_USERS.length, 0);

  let people: any = createDefaultPeopleState();
  assert.deepEqual(people.friendIds, []);
  assert.deepEqual(people.incomingRequestIds, []);
  assert.deepEqual(people.outgoingRequestIds, []);
  assert.deepEqual(people.blockedIds, []);
  assert.deepEqual(people.chats, []);
  assert.deepEqual(getAcceptedFriendsForStats(people), []);
  assert.deepEqual(searchPeople('', people), []);
  assert.deepEqual(searchPeople('', people, { excludeFriends: true }), []);
  assert.deepEqual(getChatsForAccount(people, SELF_USER_ID), []);

  assert.deepEqual(canReceiveFriendRequest(people, 'user_missing'), {
    allowed: false,
    reason: 'notFound',
  });
  assert.equal(receiveFriendRequest(people, 'user_missing').error, 'notFound');
  assert.equal(sendFriendRequest(people, 'user_missing').error, 'notFound');
  assert.deepEqual(canUserMessage(people, 'user_missing'), {
    allowed: false,
    reason: 'notFound',
  });
  assert.equal(openOrCreateDirectChat(people, 'user_missing', 1000).error, 'notFound');

  people = acceptFriendRequest(people, 'user_missing');
  people = declineFriendRequest(people, 'user_missing');
  people = cancelOutgoingFriendRequest(people, 'user_missing');
  people = blockUser(people, 'user_missing');
  people = unblockUser(people, 'user_missing');
  people = removeFriend(people, 'user_missing');
  assert.deepEqual(people.friendIds, []);
  assert.deepEqual(people.blockedIds, []);
});

test('peopleStore chat helpers validate titles, participants, messages, and missing chat IDs', () => {
  const people: any = createDefaultPeopleState();

  assert.equal(
    createGroupChat(people, { title: '   ', participantIds: ['a', 'b'] }, 1000).error,
    'emptyTitle'
  );
  assert.equal(
    createGroupChat(people, { title: 'Клуб', participantIds: ['a', 'b'] }, 1000).error,
    'minParticipants'
  );

  assert.equal(
    sendChatMessage(people, { chatId: 'missing', text: '   ' }, 1000).error,
    'emptyText'
  );
  assert.equal(
    sendChatMessage(people, { chatId: 'missing', text: 'Привет' }, 1000).error,
    'chatNotFound'
  );
  assert.equal(updateGroupChatAvatar(people, 'missing', '').error, 'chatNotFound');
  assert.equal(renameGroupChat(people, 'missing', 'Новое', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(kickGroupMember(people, 'missing', 'u1', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(addGroupMember(people, 'missing', 'u1', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(banGroupMember(people, 'missing', 'u1', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(unbanGroupMember(people, 'missing', 'u1', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(leaveGroupChat(people, 'missing', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(deleteGroupChat(people, 'missing', SELF_USER_ID).error, 'chatNotFound');
  assert.equal(deleteDirectChat(people, 'missing', SELF_USER_ID).error, 'chatNotFound');

  assert.equal(t('people.removeFriend', {}, 'ru'), 'Удалить из друзей');
  assert.equal(t('people.usersEmpty', {}, 'ru'), 'Пользователей пока нет.');
  assert.equal(t('people.usersEmpty', {}, 'en'), 'No users yet.');
});

test('accountsStore manages single primary profile without extra local test profiles', () => {
  assert.equal(normalizeAccountId(PRIMARY_ACCOUNT_ID), PRIMARY_ACCOUNT_ID);
  assert.equal(normalizeAccountId('unknown'), PRIMARY_ACCOUNT_ID);
  assert.equal(isLocalAccountId(PRIMARY_ACCOUNT_ID), true);
  assert.equal(isLocalAccountId('user_missing'), false);

  let accounts = createDefaultAccounts({ nickname: 'Акира' });
  assert.equal(accounts.length, 1);
  assert.equal(getAccountProfile(accounts, PRIMARY_ACCOUNT_ID).nickname, 'Акира');

  accounts = updateAccountProfile(accounts, PRIMARY_ACCOUNT_ID, {
    nickname: 'Акира2',
    avatarUrl: 'https://example.com/akira.png',
  });
  assert.equal(getAccountProfile(accounts, PRIMARY_ACCOUNT_ID).nickname, 'Акира2');
  assert.equal(
    getAccountProfile(accounts, PRIMARY_ACCOUNT_ID).avatarUrl,
    'https://example.com/akira.png'
  );
});
