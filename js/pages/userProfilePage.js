import {
  t,
  translateFolderLabel,
  translateGenre,
} from '../i18n/index.js';
import {
  getAccountProfile,
  isLocalAccountId,
} from '../people/accountsStore.js';
import {
  SELF_USER_ID,
  acceptFriendRequest,
  blockUser,
  cancelOutgoingFriendRequest,
  getCommunityUserById,
  getUserRelation,
  isEitherBlocked,
  isUserBlocked,
  openOrCreateDirectChat,
  removeFriend,
  savePeopleState,
  sendFriendRequest,
  unblockUser,
} from '../people/peopleStore.js';
import { getAllFolders, loadCustomFolders } from '../profile/customFolders.js';
import {
  createDefaultPrivacyState,
  filterVisibleFoldersForVisitor,
  filterVisibleSlotFoldersForVisitor,
  loadPrivacyState,
  resolveProfileVisibilityForVisitor,
} from '../profile/privacyStorage.js';
import { computeAccountWatchSummary } from '../profile/statsEngine.js';
import { loadUserStatus } from '../profile/userStatus.js';
import { FOLDERS_META } from '../slotsData.js';
import { applyAvatarCropToImage } from '../profile/avatarCropStore.js';
import { el } from '../utils/dom.js';
import { attachInertialHorizontalScroll } from '../utils/inertialScroll.js';

function resolveViewedUser(state, userId, slots = []) {
  if (isLocalAccountId(userId)) {
    const acc = getAccountProfile(state.accounts, userId);
    const base = getCommunityUserById(userId);
    const folders = state.accountSlotFolders?.[userId] || {};
    const summary = computeAccountWatchSummary(slots, folders);
    const savedStatus = loadUserStatus(userId);
    const publicStatus = savedStatus === 'invisible' ? 'offline' : 'online';
    return {
      id: userId,
      nickname: acc?.nickname || base?.nickname || t('user.guest'),
      handle: acc?.handle || base?.handle || '@profile',
      color: acc?.color || base?.color || '#8B5CF6',
      avatarUrl: acc?.avatarUrl || '',
      status: publicStatus,
      watchedHours: summary.hours,
      titlesCount: summary.titlesCount,
      favoriteGenre: summary.favoriteGenre,
      slotFolders: folders,
      customFolders: loadCustomFolders(userId),
      isLocalAccount: true,
      slot: acc?.slot || 1,
    };
  }
  const user = getCommunityUserById(userId);
  if (!user) return null;
  return {
    ...user,
    avatarUrl: '',
    slotFolders: {},
    isLocalAccount: false,
    slot: 0,
  };
}

function getStatusLabel(status) {
  if (status === 'online') return t('userProfile.statusOnline');
  if (status === 'idle') return t('userProfile.statusIdle');
  return t('userProfile.statusOffline');
}

export function renderUserProfileView({
  slots = [],
  state,
  userId,
  createCard,
  onBack,
  onNavigate,
  onRerender,
}) {
  const container = el('div', 'profile-view user-profile-view');
  container.id = 'user-profile-page';

  const backBtn = el(
    'button',
    'btn btn-secondary btn-sm user-profile-back-btn',
    t('userProfile.back')
  );
  backBtn.type = 'button';
  backBtn.id = 'user-profile-back-btn';
  backBtn.addEventListener('click', () => {
    if (typeof onBack === 'function') {
      onBack();
    } else {
      onNavigate('people');
    }
  });
  container.appendChild(backBtn);

  const user = resolveViewedUser(state, userId, slots);
  if (!user) {
    if (typeof onNavigate === 'function') {
      queueMicrotask(() => onNavigate('home'));
    }
    return container;
  }

  const activeAccountId = state.activeAccountId || SELF_USER_ID;
  const isOwner = user.id === activeAccountId;
  const targetPrivacy = user.isLocalAccount
    ? loadPrivacyState(user.id)
    : createDefaultPrivacyState();
  const visibility = resolveProfileVisibilityForVisitor(targetPrivacy, {
    isOwner,
  });
  const people = state.peopleState;
  const isBlocked = isUserBlocked(people, user.id, activeAccountId);
  const blockedEither = isEitherBlocked(people, activeAccountId, user.id);
  const relation = getUserRelation(people, user.id, activeAccountId);
  const canManageCommunityRelation = !isOwner;

  function commitPeople(nextPeopleState) {
    state.peopleState = savePeopleState(nextPeopleState);
    onRerender();
  }

  const unifiedSheet = el('div', 'profile-unified-sheet');

  const identityCard = el('section', 'profile-identity-card');
  const userRow = el('div', 'profile-user-row user-profile-header-row');

  const identityLeft = el('div', 'user-profile-identity-left');

  const avatarBox = el(
    'div',
    user.avatarUrl ? 'user-profile-avatar has-image' : 'user-profile-avatar'
  );
  avatarBox.style.setProperty('--avatar-tint', user.color || '#6366F1');
  if (user.avatarUrl) {
    const frame = el('span', 'avatar-crop-frame');
    const img = document.createElement('img');
    img.className = 'people-avatar-img';
    img.src = user.avatarUrl;
    img.alt = user.nickname;
    img.draggable = false;
    applyAvatarCropToImage(frame, img, user.avatarUrl);
    frame.appendChild(img);
    avatarBox.appendChild(frame);
  } else {
    avatarBox.appendChild(
      el(
        'span',
        'user-profile-avatar-letter',
        user.nickname.charAt(0).toUpperCase() || '?'
      )
    );
  }
  const statusDot = el(
    'span',
    `people-presence-dot is-${user.status || 'offline'}`
  );
  statusDot.setAttribute('aria-hidden', 'true');
  avatarBox.appendChild(statusDot);
  identityLeft.appendChild(avatarBox);

  const info = el('div', 'user-profile-info');
  const titleRow = el('div', 'user-profile-title-row');
  titleRow.appendChild(el('h1', 'profile-title', user.nickname));
  if (relation === 'friend') {
    titleRow.appendChild(
      el('span', 'people-rel-tag is-friend', t('people.badgeFriend'))
    );
  }
  info.appendChild(titleRow);

  const metaStrip = el('div', 'profile-meta-strip');
  const handleItem = el('span', 'profile-meta-item');
  handleItem.appendChild(el('span', 'profile-meta-value', user.handle));
  metaStrip.appendChild(handleItem);

  const statusItem = el('span', 'profile-meta-item');
  statusItem.appendChild(
    el('span', 'profile-meta-label', getStatusLabel(user.status))
  );
  metaStrip.appendChild(statusItem);

  const visibleSlotFolders = filterVisibleSlotFoldersForVisitor(
    user.slotFolders || {},
    targetPrivacy,
    { isOwner }
  );
  const visibleSummary = user.isLocalAccount
    ? computeAccountWatchSummary(slots, visibleSlotFolders)
    : {
        hours: user.watchedHours,
        titlesCount: Number(user.titlesCount || 0),
        favoriteGenre: user.favoriteGenre,
      };

  if (visibility.canViewProfile) {
    if (visibility.canViewBookmarks) {
      const hoursItem = el('span', 'profile-meta-item');
      hoursItem.appendChild(
        el('span', 'profile-meta-label', `${t('userProfile.watchedHours')}:`)
      );
      hoursItem.appendChild(
        el(
          'span',
          'profile-meta-value tabular-nums',
          t('stats.friendsHoursShort', { hours: visibleSummary.hours })
        )
      );
      metaStrip.appendChild(hoursItem);

      if (visibleSummary.favoriteGenre && visibleSummary.favoriteGenre !== '—') {
        const genreItem = el('span', 'profile-meta-item');
        genreItem.appendChild(
          el('span', 'profile-meta-label', `${t('userProfile.favoriteGenre')}:`)
        );
        genreItem.appendChild(
          el(
            'span',
            'profile-meta-value',
            translateGenre(visibleSummary.favoriteGenre)
          )
        );
        metaStrip.appendChild(genreItem);
      }
    }
  }

  info.appendChild(metaStrip);

  if (blockedEither) {
    info.appendChild(
      el('p', 'user-profile-blocked-hint', t('userProfile.blockedHint'))
    );
  }

  identityLeft.appendChild(info);
  userRow.appendChild(identityLeft);

  const actions = el('div', 'user-profile-actions');
  if (!isOwner && relation === 'friend' && !blockedEither) {
    const msgBtn = el('button', 'btn btn-primary btn-sm', t('userProfile.sendMessage'));
    msgBtn.type = 'button';
    msgBtn.id = 'user-profile-message-btn';
    msgBtn.addEventListener('click', () => {
      const res = openOrCreateDirectChat(
        state.peopleState,
        user.id,
        Date.now(),
        activeAccountId
      );
      if (res.error || !res.chat) return;
      state.peopleState = savePeopleState(res.state);
      state.peopleActiveChatId = res.chat.id;
      state.peopleTab = 'chats';
      state.peopleChatMembersOpen = false;
      state.peopleGroupCreateOpen = false;
      state.peopleGroupRenameOpen = false;
      state.peopleGroupAddMemberOpen = false;
      state.peopleReplyTo = null;
      onNavigate('people');
    });
    actions.appendChild(msgBtn);
  }

  if (canManageCommunityRelation) {
    if (isBlocked) {
      const unblockBtn = el(
        'button',
        'btn btn-secondary btn-sm',
        t('people.unblock')
      );
      unblockBtn.type = 'button';
      unblockBtn.id = 'user-profile-unblock-btn';
      unblockBtn.addEventListener('click', () => {
        commitPeople(unblockUser(state.peopleState, user.id, activeAccountId));
      });
      actions.appendChild(unblockBtn);
    } else {
      if (relation === 'none' && !blockedEither) {
        const addBtn = el(
          'button',
          'btn btn-secondary btn-sm',
          t('people.addFriend')
        );
        addBtn.type = 'button';
        addBtn.addEventListener('click', () => {
          commitPeople(
            sendFriendRequest(state.peopleState, user.id, activeAccountId).state
          );
        });
        actions.appendChild(addBtn);
      } else if (relation === 'incoming') {
        const acceptBtn = el(
          'button',
          'btn btn-sm people-btn-accept',
          t('people.accept')
        );
        acceptBtn.type = 'button';
        acceptBtn.addEventListener('click', () => {
          commitPeople(
            acceptFriendRequest(state.peopleState, user.id, activeAccountId)
          );
        });
        actions.appendChild(acceptBtn);
      } else if (relation === 'outgoing') {
        const cancelBtn = el(
          'button',
          'btn btn-sm people-btn-decline',
          t('people.cancelRequest')
        );
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', () => {
          commitPeople(
            cancelOutgoingFriendRequest(
              state.peopleState,
              user.id,
              activeAccountId
            )
          );
        });
        actions.appendChild(cancelBtn);
      } else if (relation === 'friend') {
        const remBtn = el(
          'button',
          'btn btn-sm people-btn-decline',
          t('people.removeFriend')
        );
        remBtn.type = 'button';
        remBtn.addEventListener('click', () => {
          commitPeople(removeFriend(state.peopleState, user.id, activeAccountId));
        });
        actions.appendChild(remBtn);
      }

      const blockBtn = el(
        'button',
        'btn btn-sm people-btn-block',
        t('people.block')
      );
      blockBtn.type = 'button';
      blockBtn.id = 'user-profile-block-btn';
      blockBtn.addEventListener('click', () => {
        commitPeople(blockUser(state.peopleState, user.id, activeAccountId));
      });
      actions.appendChild(blockBtn);
    }
  }

  userRow.appendChild(actions);
  identityCard.appendChild(userRow);
  unifiedSheet.appendChild(identityCard);

  const listsCard = el('section', 'profile-lists-section');
  const targetAllFolders = user.isLocalAccount
    ? getAllFolders(user.customFolders || [])
    : FOLDERS_META;
  const availableFolders = filterVisibleFoldersForVisitor(
    targetAllFolders,
    targetPrivacy,
    { isOwner }
  );

  if (!visibility.canViewProfile) {
    const noticeBox = el('div', 'empty-state-box user-profile-privacy-box');
    noticeBox.id = 'user-profile-private-notice';
    noticeBox.appendChild(
      el('p', 'empty-state-text', t('userProfile.privateProfileNotice'))
    );
    listsCard.appendChild(noticeBox);
    unifiedSheet.appendChild(listsCard);
    container.appendChild(unifiedSheet);
    return container;
  }

  if (!visibility.canViewBookmarks || availableFolders.length === 0) {
    const noticeBox = el('div', 'empty-state-box user-profile-privacy-box');
    noticeBox.id = 'user-profile-bookmarks-hidden-notice';
    noticeBox.appendChild(
      el('p', 'empty-state-text', t('userProfile.bookmarksHiddenNotice'))
    );
    listsCard.appendChild(noticeBox);
    unifiedSheet.appendChild(listsCard);
    container.appendChild(unifiedSheet);
    return container;
  }

  const folderFolders = visibleSlotFolders;

  if (!availableFolders.some((f) => f.key === state.viewedUserProfileTab)) {
    const firstNonEmpty = availableFolders.find((f) =>
      slots.some((s) => folderFolders[s.id] === f.key)
    );
    state.viewedUserProfileTab =
      firstNonEmpty?.key || availableFolders[0]?.key || 'watching';
  }

  const tabsHeader = el('div', 'profile-lists-header');
  const tabsBar = el('div', 'profile-tabs-bar');
  tabsBar.setAttribute('role', 'tablist');
  attachInertialHorizontalScroll(tabsBar, {
    wheelMultiplier: 0.35,
    friction: 0.9,
    maxVelocity: 85,
  });

  const gridContainer = el('div', 'user-profile-bookmarks-body');

  function renderFolderGrid(folderKey) {
    gridContainer.replaceChildren();
    const folderSlots = slots.filter((slot) => folderFolders[slot.id] === folderKey);
    if (folderSlots.length === 0) {
      const emptyBox = el('div', 'empty-state-box');
      emptyBox.appendChild(el('p', 'empty-state-text', t('profile.folderEmpty')));
      gridContainer.appendChild(emptyBox);
      return;
    }
    const grid = el('div', 'catalog-grid profile-grid');
    folderSlots.forEach((slot) => {
      if (typeof createCard === 'function') {
        grid.appendChild(createCard(slot));
      }
    });
    gridContainer.appendChild(grid);
  }

  availableFolders.forEach((folder) => {
    const isActive = state.viewedUserProfileTab === folder.key;
    const tabBtn = el(
      'button',
      isActive ? 'profile-tab-btn is-active' : 'profile-tab-btn',
      translateFolderLabel(folder)
    );
    tabBtn.type = 'button';
    tabBtn.setAttribute('role', 'tab');
    tabBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    tabBtn.style.setProperty('--folder-color', folder.color);
    tabBtn.addEventListener('click', () => {
      state.viewedUserProfileTab = folder.key;
      tabsBar.querySelectorAll('.profile-tab-btn').forEach((btn) => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-selected', 'false');
      });
      tabBtn.classList.add('is-active');
      tabBtn.setAttribute('aria-selected', 'true');
      renderFolderGrid(folder.key);
    });
    tabsBar.appendChild(tabBtn);
  });

  tabsHeader.appendChild(tabsBar);
  listsCard.appendChild(tabsHeader);
  renderFolderGrid(state.viewedUserProfileTab);
  listsCard.appendChild(gridContainer);
  unifiedSheet.appendChild(listsCard);

  container.appendChild(unifiedSheet);
  return container;
}
