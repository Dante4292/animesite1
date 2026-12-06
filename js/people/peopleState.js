import { readJsonStorage, removeStorageKey, writeJsonStorage } from '../storage.js';
import {
  COMMUNITY_USER_MAP as USER_MAP,
  LOCAL_PROFILE_ID_SET,
  SELF_USER_ID,
} from './communityUsers.js';

export const PEOPLE_STORAGE_KEY = 'anime_people_state';

export function isKnownAccountOrUserId(id) {
  return id === SELF_USER_ID || USER_MAP.has(id);
}

export function isLocalProfileId(id) {
  return LOCAL_PROFILE_ID_SET.has(String(id || ''));
}

function createDefaultAccountRelations() {
  return {};
}

export function createDefaultPeopleState() {
  return {
    friendIds: [],
    incomingRequestIds: [],
    outgoingRequestIds: [],
    blockedIds: [],
    accountRelations: createDefaultAccountRelations(),
    chats: [],
  };
}

export function uniqueValidUserIds(list, excludeSet = new Set(), allowSelf = false) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const id = String(raw || '').trim();
    const isValid = allowSelf ? isKnownAccountOrUserId(id) : USER_MAP.has(id);
    if (!id || !isValid || seen.has(id) || excludeSet.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function normalizeRelationBucket(rawBucket, ownerId) {
  const allowSelf = ownerId !== SELF_USER_ID;
  const selfExclude = new Set([ownerId]);
  const blockedIds = uniqueValidUserIds(
    rawBucket?.blockedIds,
    selfExclude,
    allowSelf
  );
  const blockedSet = new Set([...selfExclude, ...blockedIds]);
  const friendIds = uniqueValidUserIds(
    rawBucket?.friendIds,
    blockedSet,
    allowSelf
  );
  const blockedOrFriend = new Set([...blockedSet, ...friendIds]);
  const incomingRequestIds = uniqueValidUserIds(
    rawBucket?.incomingRequestIds,
    blockedOrFriend,
    allowSelf
  );
  const outgoingRequestIds = uniqueValidUserIds(
    rawBucket?.outgoingRequestIds,
    new Set([...blockedOrFriend, ...incomingRequestIds]),
    allowSelf
  );
  return {
    friendIds,
    incomingRequestIds,
    outgoingRequestIds,
    blockedIds,
  };
}

function normalizeReplyTo(rawReply) {
  if (!rawReply || typeof rawReply !== 'object') return null;
  const messageId = String(rawReply.messageId || '').trim();
  const text = String(rawReply.text || '').trim().slice(0, 160);
  if (!messageId || !text) return null;
  return {
    messageId,
    senderId: String(rawReply.senderId || '').trim(),
    senderName: String(rawReply.senderName || '').trim() || 'Пользователь',
    text,
  };
}

function normalizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];
  const out = [];
  const seen = new Set();
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') continue;
    const text = String(item.text || '').trim();
    const senderId = String(item.senderId || '').trim();
    if (!text || !senderId) continue;
    const id = String(item.id || '').trim() || `msg_${out.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      senderId,
      senderName: String(item.senderName || '').trim() || 'Пользователь',
      text: text.slice(0, 1000),
      time: String(item.time || ''),
      createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : 0,
      replyTo: normalizeReplyTo(item.replyTo),
    });
  }
  return out;
}

export function sanitizeGroupAvatarUrl(rawUrl) {
  const val = String(rawUrl || '').trim();
  if (!val) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(val)) {
    return val;
  }
  if (/^https?:\/\//i.test(val)) {
    return val.slice(0, 2048);
  }
  return '';
}

function normalizeChats(rawChats) {
  if (!Array.isArray(rawChats)) return [];
  const out = [];
  const seen = new Set();
  for (const item of rawChats) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').trim();
    if (!id || seen.has(id)) continue;
    const type = item.type === 'group' ? 'group' : 'direct';
    const rawOwner = String(item.ownerId || '').trim();
    const ownerId = isKnownAccountOrUserId(rawOwner) ? rawOwner : SELF_USER_ID;
    const allowSelfInList = ownerId !== SELF_USER_ID;
    const ownerExclude = new Set([ownerId]);
    const bannedIds =
      type === 'group'
        ? uniqueValidUserIds(item.bannedIds, ownerExclude, allowSelfInList)
        : [];
    const bannedOrOwner = new Set([...bannedIds, ownerId]);
    const participantIds = uniqueValidUserIds(
      item.participantIds,
      bannedOrOwner,
      allowSelfInList
    );
    if (type === 'direct' && participantIds.length !== 1) continue;
    seen.add(id);
    const adminId =
      type === 'group'
        ? String(item.adminId || '').trim() || ownerId
        : '';
    out.push({
      id,
      type,
      title: String(item.title || '').trim().slice(0, 48),
      ownerId,
      adminId,
      avatarUrl: type === 'group' ? sanitizeGroupAvatarUrl(item.avatarUrl) : '',
      participantIds,
      bannedIds,
      messages: normalizeMessages(item.messages),
      updatedAt: Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : 0,
    });
  }
  return out;
}

export function normalizePeopleState(raw) {
  if (!raw || typeof raw !== 'object') {
    return createDefaultPeopleState();
  }
  const primary = normalizeRelationBucket(raw, SELF_USER_ID);
  const accountRelations = {};

  return {
    friendIds: primary.friendIds,
    incomingRequestIds: primary.incomingRequestIds,
    outgoingRequestIds: primary.outgoingRequestIds,
    blockedIds: primary.blockedIds,
    accountRelations,
    chats: normalizeChats(raw.chats),
  };
}

export function loadPeopleState() {
  const parsed = readJsonStorage(PEOPLE_STORAGE_KEY, null);
  return parsed ? normalizePeopleState(parsed) : createDefaultPeopleState();
}

export function savePeopleState(peopleState) {
  const normalized = normalizePeopleState(peopleState);
  writeJsonStorage(PEOPLE_STORAGE_KEY, normalized);
  return normalized;
}

export function clearPeopleState() {
  removeStorageKey(PEOPLE_STORAGE_KEY);
  return createDefaultPeopleState();
}

export function getAccountRelations(peopleState, actorId = SELF_USER_ID) {
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (resolvedActor === SELF_USER_ID) {
    return {
      friendIds: Array.isArray(peopleState?.friendIds) ? peopleState.friendIds : [],
      incomingRequestIds: Array.isArray(peopleState?.incomingRequestIds)
        ? peopleState.incomingRequestIds
        : [],
      outgoingRequestIds: Array.isArray(peopleState?.outgoingRequestIds)
        ? peopleState.outgoingRequestIds
        : [],
      blockedIds: Array.isArray(peopleState?.blockedIds) ? peopleState.blockedIds : [],
    };
  }
  const bucket = peopleState?.accountRelations?.[resolvedActor];
  return {
    friendIds: Array.isArray(bucket?.friendIds) ? bucket.friendIds : [],
    incomingRequestIds: Array.isArray(bucket?.incomingRequestIds)
      ? bucket.incomingRequestIds
      : [],
    outgoingRequestIds: Array.isArray(bucket?.outgoingRequestIds)
      ? bucket.outgoingRequestIds
      : [],
    blockedIds: Array.isArray(bucket?.blockedIds) ? bucket.blockedIds : [],
  };
}

export function setAccountRelations(state, actorId, bucket) {
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (resolvedActor === SELF_USER_ID) {
    return {
      ...state,
      friendIds: bucket.friendIds,
      incomingRequestIds: bucket.incomingRequestIds,
      outgoingRequestIds: bucket.outgoingRequestIds,
      blockedIds: bucket.blockedIds,
    };
  }
  return {
    ...state,
    accountRelations: {
      ...(state.accountRelations || createDefaultAccountRelations()),
      [resolvedActor]: bucket,
    },
  };
}

export function isUserBlocked(peopleState, userId, actorId = SELF_USER_ID) {
  const rel = getAccountRelations(peopleState, actorId);
  return rel.blockedIds.includes(userId);
}

export function isEitherBlocked(peopleState, userA, userB) {
  if (!userA || !userB) return false;
  if (isLocalProfileId(userA) && isUserBlocked(peopleState, userB, userA)) {
    return true;
  }
  if (isLocalProfileId(userB) && isUserBlocked(peopleState, userA, userB)) {
    return true;
  }
  return false;
}

export function isUserFriend(peopleState, userId, actorId = SELF_USER_ID) {
  const rel = getAccountRelations(peopleState, actorId);
  return rel.friendIds.includes(userId);
}

export function getUserRelation(peopleState, userId, actorId = SELF_USER_ID) {
  const rel = getAccountRelations(peopleState, actorId);
  if (rel.blockedIds.includes(userId)) return 'blocked';
  if (rel.friendIds.includes(userId)) return 'friend';
  if (rel.incomingRequestIds.includes(userId)) return 'incoming';
  if (rel.outgoingRequestIds.includes(userId)) return 'outgoing';
  return 'none';
}

export function getChatAllMemberIds(chat) {
  if (!chat) return [];
  const ownerId = chat.ownerId || SELF_USER_ID;
  const bannedSet = new Set(Array.isArray(chat.bannedIds) ? chat.bannedIds : []);
  const members = [];
  if (!bannedSet.has(ownerId)) {
    members.push(ownerId);
  }
  for (const uid of chat.participantIds || []) {
    if (!bannedSet.has(uid) && !members.includes(uid)) {
      members.push(uid);
    }
  }
  return members;
}

export function getDirectChatPeerId(chat, viewerId = SELF_USER_ID) {
  if (!chat || chat.type !== 'direct') return '';
  const ownerId = chat.ownerId || SELF_USER_ID;
  const otherId = chat.participantIds?.[0] || '';
  if (viewerId === ownerId) return otherId;
  if (viewerId === otherId) return ownerId;
  return otherId;
}

export function getChatsForAccount(peopleState, accountId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  return state.chats.filter((chat) => {
    const members = getChatAllMemberIds(chat);
    if (members.includes(accountId)) return true;
    if (
      chat.type === 'group' &&
      Array.isArray(chat.bannedIds) &&
      chat.bannedIds.includes(accountId)
    ) {
      return true;
    }
    return false;
  });
}
