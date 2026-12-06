import {
  COMMUNITY_USERS,
  COMMUNITY_USER_MAP as USER_MAP,
  LOCAL_PROFILE_ID_SET,
  SELF_USER_ID,
} from './communityUsers.js';
import {
  getAccountRelations,
  isEitherBlocked,
  isKnownAccountOrUserId,
  isLocalProfileId,
  isUserBlocked,
  isUserFriend,
  normalizePeopleState,
  setAccountRelations,
} from './peopleState.js';

/**
 * @param {string} [query]
 * @param {any} [peopleState]
 * @param {{ includeBlocked?: boolean, excludeFriends?: boolean, excludeUserId?: string, actorId?: string }} [options]
 */
export function searchPeople(
  query = '',
  peopleState = null,
  {
    includeBlocked = false,
    excludeFriends = false,
    excludeUserId = '',
    actorId = SELF_USER_ID,
  } = {}
) {
  const q = String(query || '').trim().toLowerCase();
  const friendSet =
    excludeFriends && peopleState
      ? new Set(getAccountRelations(peopleState, actorId).friendIds)
      : null;
  return COMMUNITY_USERS.filter((user) => {
    if (excludeUserId && user.id === excludeUserId) return false;
    if (friendSet && friendSet.has(user.id)) return false;
    if (!includeBlocked && peopleState && isUserBlocked(peopleState, user.id, actorId)) {
      return false;
    }
    if (!q) return true;
    return (
      user.nickname.toLowerCase().includes(q) ||
      user.handle.toLowerCase().includes(q) ||
      user.favoriteGenre.toLowerCase().includes(q)
    );
  });
}

export function canReceiveFriendRequest(peopleState, userId, actorId = SELF_USER_ID) {
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (!isKnownAccountOrUserId(userId) || userId === resolvedActor) {
    return { allowed: false, reason: 'notFound' };
  }
  if (isEitherBlocked(peopleState, resolvedActor, userId)) {
    return { allowed: false, reason: 'blocked' };
  }
  if (isUserFriend(peopleState, userId, resolvedActor)) {
    return { allowed: false, reason: 'alreadyFriend' };
  }
  const rel = getAccountRelations(peopleState, resolvedActor);
  if (rel.incomingRequestIds.includes(userId)) {
    return { allowed: false, reason: 'alreadyPending' };
  }
  return { allowed: true, reason: '' };
}

export function receiveFriendRequest(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  const check = canReceiveFriendRequest(state, userId, resolvedActor);
  if (!check.allowed) {
    return { state, error: check.reason };
  }
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    incomingRequestIds: [userId, ...actorRel.incomingRequestIds],
    outgoingRequestIds: actorRel.outgoingRequestIds.filter((id) => id !== userId),
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      outgoingRequestIds: targetRel.outgoingRequestIds.includes(resolvedActor)
        ? targetRel.outgoingRequestIds
        : [resolvedActor, ...targetRel.outgoingRequestIds],
      incomingRequestIds: targetRel.incomingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
    });
  }
  return { state: nextState, error: '' };
}

export function sendFriendRequest(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (!isKnownAccountOrUserId(userId) || userId === resolvedActor) {
    return { state, error: 'notFound' };
  }
  if (isEitherBlocked(state, resolvedActor, userId)) {
    return { state, error: 'blocked' };
  }
  const actorRel = getAccountRelations(state, resolvedActor);
  if (actorRel.friendIds.includes(userId)) {
    return { state, error: 'alreadyFriend' };
  }
  if (actorRel.incomingRequestIds.includes(userId)) {
    return { state: acceptFriendRequest(state, userId, resolvedActor), error: '' };
  }
  if (actorRel.outgoingRequestIds.includes(userId)) {
    return { state, error: 'alreadyPending' };
  }
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    outgoingRequestIds: [userId, ...actorRel.outgoingRequestIds],
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    if (!targetRel.incomingRequestIds.includes(resolvedActor)) {
      nextState = setAccountRelations(nextState, userId, {
        ...targetRel,
        incomingRequestIds: [resolvedActor, ...targetRel.incomingRequestIds],
        outgoingRequestIds: targetRel.outgoingRequestIds.filter(
          (id) => id !== resolvedActor
        ),
      });
    }
  }
  return { state: nextState, error: '' };
}

export function cancelOutgoingFriendRequest(
  peopleState,
  userId,
  actorId = SELF_USER_ID
) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    outgoingRequestIds: actorRel.outgoingRequestIds.filter((id) => id !== userId),
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      incomingRequestIds: targetRel.incomingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
    });
  }
  return nextState;
}

export function acceptFriendRequest(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (
    !isKnownAccountOrUserId(userId) ||
    userId === resolvedActor ||
    isEitherBlocked(state, resolvedActor, userId)
  ) {
    return state;
  }
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    incomingRequestIds: actorRel.incomingRequestIds.filter((id) => id !== userId),
    outgoingRequestIds: actorRel.outgoingRequestIds.filter((id) => id !== userId),
    friendIds: actorRel.friendIds.includes(userId)
      ? actorRel.friendIds
      : [userId, ...actorRel.friendIds],
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      incomingRequestIds: targetRel.incomingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
      outgoingRequestIds: targetRel.outgoingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
      friendIds: targetRel.friendIds.includes(resolvedActor)
        ? targetRel.friendIds
        : [resolvedActor, ...targetRel.friendIds],
    });
  }
  return nextState;
}

export function declineFriendRequest(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    incomingRequestIds: actorRel.incomingRequestIds.filter((id) => id !== userId),
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      outgoingRequestIds: targetRel.outgoingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
    });
  }
  return nextState;
}

export function removeFriend(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    ...actorRel,
    friendIds: actorRel.friendIds.filter((id) => id !== userId),
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      friendIds: targetRel.friendIds.filter((id) => id !== resolvedActor),
    });
  }
  return nextState;
}

export function blockUser(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  if (!isKnownAccountOrUserId(userId) || userId === resolvedActor) return state;
  const actorRel = getAccountRelations(state, resolvedActor);
  let nextState = setAccountRelations(state, resolvedActor, {
    blockedIds: actorRel.blockedIds.includes(userId)
      ? actorRel.blockedIds
      : [userId, ...actorRel.blockedIds],
    friendIds: actorRel.friendIds.filter((id) => id !== userId),
    incomingRequestIds: actorRel.incomingRequestIds.filter((id) => id !== userId),
    outgoingRequestIds: actorRel.outgoingRequestIds.filter((id) => id !== userId),
  });
  if (isLocalProfileId(userId)) {
    const targetRel = getAccountRelations(nextState, userId);
    nextState = setAccountRelations(nextState, userId, {
      ...targetRel,
      friendIds: targetRel.friendIds.filter((id) => id !== resolvedActor),
      incomingRequestIds: targetRel.incomingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
      outgoingRequestIds: targetRel.outgoingRequestIds.filter(
        (id) => id !== resolvedActor
      ),
    });
  }
  return nextState;
}

export function unblockUser(peopleState, userId, actorId = SELF_USER_ID) {
  const state = normalizePeopleState(peopleState);
  const resolvedActor = isLocalProfileId(actorId) ? actorId : SELF_USER_ID;
  const actorRel = getAccountRelations(state, resolvedActor);
  return setAccountRelations(state, resolvedActor, {
    ...actorRel,
    blockedIds: actorRel.blockedIds.filter((id) => id !== userId),
  });
}

export function canUserMessage(peopleState, userId, actorId = SELF_USER_ID) {
  if (!isKnownAccountOrUserId(userId)) return { allowed: false, reason: 'notFound' };
  if (isEitherBlocked(peopleState, actorId, userId)) {
    return { allowed: false, reason: 'blocked' };
  }
  if (!isUserFriend(peopleState, userId, actorId)) {
    return { allowed: false, reason: 'notFriend' };
  }
  return { allowed: true, reason: '' };
}

/**
 * @param {any} peopleState
 * @param {string} [actorId]
 * @param {Array<any>} [accounts]
 * @param {Record<string, any> | null} [accountStatsMap]
 */
export function getAcceptedFriendsForStats(
  peopleState,
  actorId = SELF_USER_ID,
  accounts = [],
  accountStatsMap = null
) {
  const state = normalizePeopleState(peopleState);
  const rel = getAccountRelations(state, actorId);
  const accountsById = new Map(
    (Array.isArray(accounts) ? accounts : []).map((a) => [a.id, a])
  );
  return rel.friendIds
    .map((id) => {
      const dynamicStats =
        accountStatsMap && typeof accountStatsMap === 'object'
          ? accountStatsMap[id]
          : null;
      if (id === SELF_USER_ID) {
        const acc = accountsById.get(SELF_USER_ID);
        return {
          id: SELF_USER_ID,
          name: acc?.nickname || 'Гость',
          hours: dynamicStats ? dynamicStats.hours : acc?.watchedHours ?? 0,
          titlesCount: dynamicStats ? dynamicStats.titlesCount : acc?.titlesCount ?? 0,
          color: acc?.color || '#8B5CF6',
        };
      }
      const user = USER_MAP.get(id);
      if (!user) return null;
      const acc = accountsById.get(id);
      const isLocal = LOCAL_PROFILE_ID_SET.has(id);
      return {
        id: user.id,
        name: acc?.nickname || user.nickname,
        hours:
          isLocal && dynamicStats
            ? dynamicStats.hours
            : isLocal
              ? acc?.watchedHours ?? 0
              : user.watchedHours,
        titlesCount:
          isLocal && dynamicStats
            ? dynamicStats.titlesCount
            : isLocal
              ? acc?.titlesCount ?? 0
              : user.titlesCount,
        color: acc?.color || user.color,
      };
    })
    .filter(Boolean);
}
