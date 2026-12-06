import { getDisplayNickname, t } from '../i18n/index.js';
import {
  PRIMARY_ACCOUNT_ID,
  getAccountProfile,
  isLocalAccountId,
} from './accountsStore.js';
import {
  COMMUNITY_USERS,
  acceptFriendRequest,
  blockUser,
  cancelOutgoingFriendRequest,
  declineFriendRequest,
  getCommunityUserById,
  getUserRelation,
  isEitherBlocked,
  removeFriend,
  sendFriendRequest,
  unblockUser,
} from './peopleStore.js';
import { createAvatarBadge } from './peopleUiHelpers.js';
import { computeAccountWatchSummary } from '../profile/statsEngine.js';
import { el } from '../utils/dom.js';

export function resolveDisplayUser(state, userId, slots = []) {
  if (isLocalAccountId(userId)) {
    const acc = getAccountProfile(state.accounts, userId);
    const base = getCommunityUserById(userId);
    const rawNick = acc?.nickname || base?.nickname || 'Гость';
    const nickname =
      rawNick === 'Гость' ? getDisplayNickname({ nickname: 'Гость' }) : rawNick;
    const folders = state.accountSlotFolders?.[userId] || {};
    const summary = computeAccountWatchSummary(slots, folders);
    return {
      id: userId,
      nickname,
      handle: acc?.handle || base?.handle || '@profile',
      status: acc?.status || 'online',
      watchedHours: summary.hours,
      titlesCount: summary.titlesCount,
      favoriteGenre: summary.favoriteGenre,
      color: acc?.color || base?.color || '#8B5CF6',
      avatarUrl: acc?.avatarUrl || '',
      isLocalAccount: true,
      slot: acc?.slot || 1,
    };
  }
  const user = getCommunityUserById(userId);
  if (!user) return null;
  return { ...user, avatarUrl: '', isLocalAccount: false, slot: 0 };
}

export function getAllDirectoryUsers(state, activeAccountId, slots = []) {
  const list = [];
  if (activeAccountId !== PRIMARY_ACCOUNT_ID) {
    const primary = resolveDisplayUser(state, PRIMARY_ACCOUNT_ID, slots);
    if (primary) list.push(primary);
  }
  for (const u of COMMUNITY_USERS) {
    if (u.id === activeAccountId) continue;
    if (isLocalAccountId(u.id)) {
      const localAcc = resolveDisplayUser(state, u.id, slots);
      if (localAcc) list.push(localAcc);
    } else {
      list.push({ ...u, avatarUrl: '', isLocalAccount: false, slot: 0 });
    }
  }
  return list;
}

export function createProfileNickBtn(userId, label, extraClass = '', onOpenProfile = null) {
  const cls = ['people-nick-link-btn'];
  if (extraClass) cls.push(extraClass);
  const btn = el('button', cls.join(' '), label);
  btn.type = 'button';
  btn.dataset.profileUserId = userId;
  btn.setAttribute(
    'aria-label',
    t('people.openUserProfileAria', { name: label })
  );
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (typeof onOpenProfile === 'function') {
      onOpenProfile(userId);
    }
  });
  return btn;
}

export function createUserCard({
  user,
  mode = 'search',
  state,
  slots,
  people,
  activeAccountId,
  onOpenProfile,
  onOpenDirectChat,
  onCommitPeople,
}) {
  const resolved = resolveDisplayUser(state, user.id, slots) || user;
  const relation = getUserRelation(people, resolved.id, activeAccountId);
  const blockedEither = isEitherBlocked(people, activeAccountId, resolved.id);
  const card = el('article', 'people-user-card');
  card.dataset.userId = resolved.id;

  const info = el('div', 'people-user-info');
  info.appendChild(
    createAvatarBadge(
      resolved.nickname,
      resolved.color,
      resolved.status,
      resolved.avatarUrl || ''
    )
  );

  const meta = el('div', 'people-user-meta');
  const nameRow = el('div', 'people-user-name-row');
  nameRow.appendChild(
    createProfileNickBtn(resolved.id, resolved.nickname, 'people-user-nick', onOpenProfile)
  );
  nameRow.appendChild(el('span', 'people-user-handle', resolved.handle));
  if (relation === 'friend') {
    nameRow.appendChild(el('span', 'people-rel-tag is-friend', t('people.badgeFriend')));
  } else if (relation === 'outgoing') {
    nameRow.appendChild(el('span', 'people-rel-tag is-pending', t('people.badgePending')));
  }
  meta.appendChild(nameRow);
  info.appendChild(meta);
  card.appendChild(info);

  const actions = el('div', 'people-user-actions');

  if (mode === 'request') {
    const acceptBtn = el('button', 'btn btn-sm people-btn-accept', t('people.accept'));
    acceptBtn.type = 'button';
    acceptBtn.dataset.action = 'accept';
    acceptBtn.addEventListener('click', () => {
      onCommitPeople(acceptFriendRequest(state.peopleState, resolved.id, activeAccountId));
    });

    const declineBtn = el('button', 'btn btn-sm people-btn-decline', t('people.decline'));
    declineBtn.type = 'button';
    declineBtn.dataset.action = 'decline';
    declineBtn.addEventListener('click', () => {
      onCommitPeople(declineFriendRequest(state.peopleState, resolved.id, activeAccountId));
    });

    const blockBtn = el('button', 'btn btn-sm people-btn-block', t('people.block'));
    blockBtn.type = 'button';
    blockBtn.dataset.action = 'block';
    blockBtn.addEventListener('click', () => {
      onCommitPeople(blockUser(state.peopleState, resolved.id, activeAccountId));
    });

    actions.appendChild(acceptBtn);
    actions.appendChild(declineBtn);
    actions.appendChild(blockBtn);
  } else if (mode === 'blocked') {
    const unblockBtn = el('button', 'btn btn-secondary btn-sm', t('people.unblock'));
    unblockBtn.type = 'button';
    unblockBtn.dataset.action = 'unblock';
    unblockBtn.addEventListener('click', () => {
      onCommitPeople(unblockUser(state.peopleState, resolved.id, activeAccountId));
    });
    actions.appendChild(unblockBtn);
  } else {
    if (relation === 'none' && !blockedEither) {
      const addBtn = el('button', 'btn btn-primary btn-sm', t('people.addFriend'));
      addBtn.type = 'button';
      addBtn.dataset.action = 'add-friend';
      addBtn.addEventListener('click', () => {
        const res = sendFriendRequest(state.peopleState, resolved.id, activeAccountId);
        onCommitPeople(res.state);
      });
      actions.appendChild(addBtn);
    } else if (relation === 'incoming') {
      const acceptBtn = el('button', 'btn btn-sm people-btn-accept', t('people.accept'));
      acceptBtn.type = 'button';
      acceptBtn.dataset.action = 'accept';
      acceptBtn.addEventListener('click', () => {
        onCommitPeople(acceptFriendRequest(state.peopleState, resolved.id, activeAccountId));
      });
      actions.appendChild(acceptBtn);
    } else if (relation === 'outgoing') {
      const cancelBtn = el('button', 'btn btn-sm people-btn-decline', t('people.cancelRequest'));
      cancelBtn.type = 'button';
      cancelBtn.dataset.action = 'cancel-request';
      cancelBtn.addEventListener('click', () => {
        onCommitPeople(
          cancelOutgoingFriendRequest(state.peopleState, resolved.id, activeAccountId)
        );
      });
      actions.appendChild(cancelBtn);
    } else if (relation === 'friend') {
      const removeBtn = el('button', 'btn btn-sm people-btn-decline', t('people.removeFriend'));
      removeBtn.type = 'button';
      removeBtn.dataset.action = 'remove-friend';
      removeBtn.addEventListener('click', () => {
        onCommitPeople(removeFriend(state.peopleState, resolved.id, activeAccountId));
      });
      actions.appendChild(removeBtn);
    }

    if (relation === 'friend' && !blockedEither) {
      const msgBtn = el('button', 'btn btn-secondary btn-sm', t('people.message'));
      msgBtn.type = 'button';
      msgBtn.addEventListener('click', () => onOpenDirectChat(resolved.id));
      actions.appendChild(msgBtn);
    }

    const blockBtn = el('button', 'btn btn-sm people-btn-block', t('people.blockShort'));
    blockBtn.type = 'button';
    blockBtn.title = t('people.block');
    blockBtn.addEventListener('click', () => {
      onCommitPeople(blockUser(state.peopleState, resolved.id, activeAccountId));
    });
    actions.appendChild(blockBtn);
  }

  card.appendChild(actions);
  return card;
}
