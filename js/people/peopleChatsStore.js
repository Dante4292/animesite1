import {
  COMMUNITY_USER_MAP as USER_MAP,
  SELF_USER_ID,
  getCommunityUserById,
} from './communityUsers.js';
import {
  getAccountRelations,
  getChatAllMemberIds,
  isEitherBlocked,
  isKnownAccountOrUserId,
  isUserBlocked,
  isUserFriend,
  normalizePeopleState,
  sanitizeGroupAvatarUrl,
  uniqueValidUserIds,
} from './peopleState.js';

export function openOrCreateDirectChat(
  peopleState,
  userId,
  nowMs = Date.now(),
  actorId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  if (!isKnownAccountOrUserId(userId) || userId === actorId) {
    return { state, chat: null, error: 'notFound' };
  }
  if (isEitherBlocked(state, actorId, userId)) {
    return { state, chat: null, error: 'blocked' };
  }
  if (!isUserFriend(state, userId, actorId)) {
    return { state, chat: null, error: 'notFriend' };
  }
  const existing = state.chats.find((c) => {
    if (c.type !== 'direct') return false;
    const owner = c.ownerId || SELF_USER_ID;
    const peer = c.participantIds[0];
    return (
      (owner === actorId && peer === userId) ||
      (owner === userId && peer === actorId)
    );
  });
  if (existing) {
    return { state, chat: existing, error: '' };
  }
  const peer = USER_MAP.get(userId);
  const created = {
    id: actorId === SELF_USER_ID ? `dm_${userId}` : `dm_${actorId}_${userId}`,
    type: 'direct',
    title: peer?.nickname || 'Пользователь',
    ownerId: actorId,
    adminId: '',
    avatarUrl: '',
    participantIds: [userId],
    bannedIds: [],
    messages: [],
    updatedAt: nowMs,
  };
  return {
    state: {
      ...state,
      chats: [created, ...state.chats],
    },
    chat: created,
    error: '',
  };
}

/**
 * @param {any} peopleState
 * @param {{ title: string, participantIds: string[], adminId?: string, ownerId?: string, avatarUrl?: string }} payload
 * @param {number} [nowMs]
 */
export function createGroupChat(
  peopleState,
  {
    title,
    participantIds,
    adminId = SELF_USER_ID,
    ownerId = SELF_USER_ID,
    avatarUrl = '',
  },
  nowMs = Date.now()
) {
  const state = normalizePeopleState(peopleState);
  const cleanTitle = String(title || '').trim().slice(0, 48);
  if (!cleanTitle) {
    return { state, chat: null, error: 'emptyTitle' };
  }
  const resolvedOwnerId = isKnownAccountOrUserId(ownerId) ? ownerId : SELF_USER_ID;
  const ownerRel = getAccountRelations(state, resolvedOwnerId);
  const excludeSet = new Set([...ownerRel.blockedIds, resolvedOwnerId]);
  const validParticipants = uniqueValidUserIds(
    participantIds,
    excludeSet,
    resolvedOwnerId !== SELF_USER_ID
  );
  if (validParticipants.length < 2) {
    return { state, chat: null, error: 'minParticipants' };
  }
  const created = {
    id: `grp_${nowMs}_${state.chats.length + 1}`,
    type: 'group',
    title: cleanTitle,
    ownerId: resolvedOwnerId,
    adminId: String(adminId || resolvedOwnerId),
    avatarUrl: sanitizeGroupAvatarUrl(avatarUrl),
    participantIds: validParticipants,
    bannedIds: [],
    messages: [],
    updatedAt: nowMs,
  };
  return {
    state: {
      ...state,
      chats: [created, ...state.chats],
    },
    chat: created,
    error: '',
  };
}

export function updateGroupChatAvatar(peopleState, chatId, rawAvatarUrl) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  const cleanUrl = sanitizeGroupAvatarUrl(rawAvatarUrl);
  if (rawAvatarUrl && !cleanUrl) {
    return { state, error: 'invalidAvatar' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId ? { ...chat, avatarUrl: cleanUrl } : chat
      ),
    },
    error: '',
  };
}

export function leaveGroupChat(peopleState, chatId, requesterId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (requesterId === target.ownerId) {
    return {
      state: {
        ...state,
        chats: state.chats.filter((chat) => chat.id !== chatId),
      },
      error: '',
    };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              participantIds: chat.participantIds.filter((id) => id !== requesterId),
            }
          : chat
      ),
    },
    error: '',
  };
}

export function deleteGroupChat(peopleState, chatId, requesterId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.filter((chat) => chat.id !== chatId),
    },
    error: '',
  };
}

export function deleteDirectChat(peopleState, chatId, requesterId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'direct');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  const members = getChatAllMemberIds(target);
  if (!members.includes(requesterId)) {
    return { state, error: 'notMember' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.filter((chat) => chat.id !== chatId),
    },
    error: '',
  };
}

export function renameGroupChat(
  peopleState,
  chatId,
  rawTitle,
  requesterId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  const cleanTitle = String(rawTitle || '').trim().slice(0, 48);
  if (!cleanTitle) {
    return { state, error: 'emptyTitle' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId ? { ...chat, title: cleanTitle } : chat
      ),
    },
    error: '',
  };
}

export function kickGroupMember(
  peopleState,
  chatId,
  memberId,
  requesterId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  if (!target.participantIds.includes(memberId)) {
    return { state, error: 'memberNotFound' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              participantIds: chat.participantIds.filter((id) => id !== memberId),
            }
          : chat
      ),
    },
    error: '',
  };
}

export function addGroupMember(
  peopleState,
  chatId,
  memberId,
  requesterId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  const validTarget =
    target.ownerId !== SELF_USER_ID
      ? isKnownAccountOrUserId(memberId) && memberId !== target.ownerId
      : USER_MAP.has(memberId);
  if (!validTarget) {
    return { state, error: 'notFound' };
  }
  if (isEitherBlocked(state, requesterId, memberId)) {
    return { state, error: 'blocked' };
  }
  if (target.bannedIds.includes(memberId)) {
    return { state, error: 'groupBanned' };
  }
  if (target.participantIds.includes(memberId)) {
    return { state, error: 'alreadyMember' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId
          ? { ...chat, participantIds: [...chat.participantIds, memberId] }
          : chat
      ),
    },
    error: '',
  };
}

export function banGroupMember(
  peopleState,
  chatId,
  memberId,
  requesterId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  const validTarget =
    target.ownerId !== SELF_USER_ID
      ? isKnownAccountOrUserId(memberId) && memberId !== target.adminId
      : USER_MAP.has(memberId) && memberId !== target.adminId;
  if (!validTarget) {
    return { state, error: 'memberNotFound' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              participantIds: chat.participantIds.filter((id) => id !== memberId),
              bannedIds: chat.bannedIds.includes(memberId)
                ? chat.bannedIds
                : [memberId, ...chat.bannedIds],
            }
          : chat
      ),
    },
    error: '',
  };
}

export function unbanGroupMember(
  peopleState,
  chatId,
  memberId,
  requesterId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const target = state.chats.find((c) => c.id === chatId && c.type === 'group');
  if (!target) {
    return { state, error: 'chatNotFound' };
  }
  if (target.adminId !== requesterId) {
    return { state, error: 'notAdmin' };
  }
  if (!target.bannedIds.includes(memberId)) {
    return { state, error: 'notBanned' };
  }
  return {
    state: {
      ...state,
      chats: state.chats.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              bannedIds: chat.bannedIds.filter((id) => id !== memberId),
            }
          : chat
      ),
    },
    error: '',
  };
}

/**
 * @param {any} peopleState
 * @param {{ chatId: string, senderId?: string, senderName?: string, text: string, replyToId?: string }} payload
 * @param {number} [nowMs]
 */
export function sendChatMessage(
  peopleState,
  { chatId, senderId = SELF_USER_ID, senderName = 'Гость', text, replyToId = '' },
  nowMs = Date.now()
) {
  const state = normalizePeopleState(peopleState);
  const cleanText = String(text || '').trim().slice(0, 1000);
  if (!cleanText) {
    return { state, message: null, error: 'emptyText' };
  }

  const targetChat = state.chats.find((c) => c.id === chatId);
  if (!targetChat) {
    return { state, message: null, error: 'chatNotFound' };
  }

  if (targetChat.type === 'direct') {
    const peerA = targetChat.ownerId || SELF_USER_ID;
    const peerB = targetChat.participantIds[0];
    if (isEitherBlocked(state, peerA, peerB)) {
      return { state, message: null, error: 'blocked' };
    }
    if (!isUserFriend(state, peerB, peerA)) {
      return { state, message: null, error: 'notFriend' };
    }
  } else {
    const ownerId = targetChat.ownerId || SELF_USER_ID;
    if (
      (senderId !== ownerId && isUserBlocked(state, senderId, ownerId)) ||
      (senderId !== SELF_USER_ID && isUserBlocked(state, senderId, SELF_USER_ID))
    ) {
      return { state, message: null, error: 'blocked' };
    }
  }

  if (
    targetChat.type === 'group' &&
    Array.isArray(targetChat.bannedIds) &&
    targetChat.bannedIds.includes(senderId)
  ) {
    return { state, message: null, error: 'groupBanned' };
  }

  let replyTo = null;
  if (replyToId) {
    const orig = targetChat.messages.find((m) => m.id === replyToId);
    if (orig) {
      replyTo = {
        messageId: orig.id,
        senderId: orig.senderId,
        senderName: orig.senderName,
        text: orig.text.slice(0, 160),
      };
    }
  }

  const ts = new Date(nowMs);
  const resolvedSenderName =
    String(senderName || '').trim() ||
    (senderId === SELF_USER_ID
      ? 'Гость'
      : getCommunityUserById(senderId)?.nickname || 'Пользователь');

  const message = {
    id: `msg_${nowMs}_${targetChat.messages.length + 1}`,
    senderId,
    senderName: resolvedSenderName,
    text: cleanText,
    time: ts.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    createdAt: nowMs,
    replyTo,
  };

  const nextChats = state.chats.map((chat) =>
    chat.id === chatId
      ? { ...chat, messages: [...chat.messages, message], updatedAt: nowMs }
      : chat
  );
  nextChats.sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    state: { ...state, chats: nextChats },
    message,
    error: '',
  };
}
