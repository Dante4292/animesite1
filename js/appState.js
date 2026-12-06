import { createDefaultFilterState } from './filters/filterEngine.js';
import { restoreLanguage } from './i18n/index.js';
import {
  LOCAL_ACCOUNT_IDS,
  PRIMARY_ACCOUNT_ID,
  createDefaultAccounts,
  getAccountProfile,
  loadAccountsData,
  loadActiveAccountId,
  normalizeAccountId,
} from './people/accountsStore.js';
import {
  createDefaultPeopleState,
  loadPeopleState,
} from './people/peopleState.js';
import {
  isExternalHttpUrl,
  loadSavedAvatar,
  readAvatarUrlFromLocation,
  saveAvatarToStorage,
  syncAvatarUrlToLocation,
} from './profile/avatarUrl.js';
import {
  createDefaultBlacklistState,
  loadBlacklistState,
} from './profile/blacklistStorage.js';
import { loadCustomFolders } from './profile/customFolders.js';
import { loadNicknameHistory } from './profile/nicknameHistory.js';
import {
  IDLE_TIMEOUT_MS,
  ensureRegisteredAt,
  loadCustomActivity,
  loadCustomActivityColor,
  touchLastActiveAt,
} from './profile/userActivity.js';
import {
  CUSTOM_USER_STATUS,
  DEFAULT_USER_STATUS,
  loadUserStatus,
  saveUserStatus,
} from './profile/userStatus.js';
import { loadWatchHistory } from './profile/watchHistory.js';
import {
  getAccountStorageKey,
  loadAllAccountSlotFolders,
  loadCustomBackground,
  loadSavedNickname,
  loadSlotComments,
  loadSlotFolders,
  loadSlotRatings,
  loadStatsCompareFriendIds,
  readJsonStorage,
  readTextStorage,
  restorePreferences,
  setCurrentStorageAccountId,
} from './storage.js';
import { ACCENT_STORAGE_KEY, DEFAULT_ACCENT } from './theme/accents.js';
import { GRADIENT_STORAGE_KEY } from './theme/gradientEngine.js';
import { DEFAULT_SHAPE_MODE, SHAPE_STORAGE_KEY } from './theme/shapeMode.js';

export function createInitialAppState() {
  return {
    route: 'home',
    selectedAnimeId: 1,
    targetCommentId: '',
    commentSeq: 0,
    customBgUrl: '',
    filters: createDefaultFilterState(),
    watchOrderExpanded: false,
    activeProfileTab: 'watching',
    profileListsCollapsed: true,
    profileCommentsCollapsed: true,
    profileHistoryCollapsed: true,
    folderCreateOpen: false,
    scrollToActiveFolderTab: false,
    nickHistoryExpanded: false,
    customActivityExpanded: false,
    statsFriendsPickerOpen: false,
    statsCompareFriendIds: [],
    userStatus: DEFAULT_USER_STATUS,
    isIdle: false,
    registeredAt: null,
    lastActiveAt: null,
    customActivity: '',
    customActivityColor: '',
    profile: {
      nickname: 'Гость',
      email: '',
      isAuthenticated: false,
      avatarUrl: '',
    },
    accountSlotFolders: {},
    slotFolders: {},
    slotRatings: {},
    slotComments: {},
    watchHistory: [],
    nicknameHistory: [],
    customFolders: [],
    peopleState: createDefaultPeopleState(),
    peopleTab: 'search',
    peopleSearchQuery: '',
    peopleActiveChatId: '',
    peopleGroupCreateOpen: false,
    peopleChatMembersOpen: false,
    peopleGroupRenameOpen: false,
    peopleGroupAddMemberOpen: false,
    peopleReplyTo: null,
    activeAccountId: PRIMARY_ACCOUNT_ID,
    accounts: createDefaultAccounts(),
    viewedUserId: '',
    blacklist: createDefaultBlacklistState(),
    routeHistory: [],
    settingsSection: '',
  };
}

export function syncActiveAccountToProfile(state) {
  const active = getAccountProfile(state.accounts, state.activeAccountId);
  if (!active) return;
  state.profile.nickname = active.nickname;
  state.profile.avatarUrl = active.avatarUrl || '';
  if (!state.accountSlotFolders || typeof state.accountSlotFolders !== 'object') {
    state.accountSlotFolders = {};
  }
  if (!state.accountSlotFolders[state.activeAccountId]) {
    state.accountSlotFolders[state.activeAccountId] = {};
  }
  state.slotFolders = state.accountSlotFolders[state.activeAccountId];
}

export function hasCommentsByAccount(slotComments, accountId) {
  const targetId = normalizeAccountId(accountId);
  for (const list of Object.values(slotComments || {})) {
    if (!Array.isArray(list)) continue;
    for (const comment of list) {
      if (!comment || !comment.text) continue;
      const authorId = String(comment.authorId || '').trim() || PRIMARY_ACCOUNT_ID;
      if (authorId === targetId) return true;
    }
  }
  return false;
}

export function isAccountEmpty(state, accountId = state?.activeAccountId) {
  const id = normalizeAccountId(accountId);

  const folders =
    state?.accountSlotFolders?.[id] ??
    (id === state?.activeAccountId ? state?.slotFolders : null) ??
    loadSlotFolders(id);
  if (folders && Object.keys(folders).length > 0) return false;

  if (hasCommentsByAccount(state?.slotComments, id)) return false;

  const ratings =
    id === state?.activeAccountId && state?.slotRatings
      ? state.slotRatings
      : loadSlotRatings(id);
  if (ratings && Object.keys(ratings).length > 0) return false;

  const customFolders =
    id === state?.activeAccountId && Array.isArray(state?.customFolders)
      ? state.customFolders
      : loadCustomFolders(id);
  if (customFolders.length > 0) return false;

  const blacklist =
    id === state?.activeAccountId && state?.blacklist
      ? state.blacklist
      : loadBlacklistState(id);
  if (
    (blacklist?.genres?.length || 0) > 0 ||
    (blacklist?.tags?.length || 0) > 0
  ) {
    return false;
  }

  if (loadCustomBackground(id)) return false;

  const savedAccent = readTextStorage(
    getAccountStorageKey(ACCENT_STORAGE_KEY, id),
    ''
  );
  if (savedAccent && savedAccent !== DEFAULT_ACCENT) return false;

  const savedShape = readTextStorage(
    getAccountStorageKey(SHAPE_STORAGE_KEY, id),
    ''
  );
  if (savedShape && savedShape !== DEFAULT_SHAPE_MODE) return false;

  const savedGradient = readJsonStorage(
    getAccountStorageKey(GRADIENT_STORAGE_KEY, id),
    null
  );
  if (savedGradient && Boolean(savedGradient.enabled)) return false;

  return true;
}

function loadAccountScopedState(state, accountId) {
  const id = normalizeAccountId(accountId);
  setCurrentStorageAccountId(id);
  state.customBgUrl = restorePreferences(id);
  state.nicknameHistory = loadNicknameHistory(id);
  state.customFolders = loadCustomFolders(id);
  state.blacklist = loadBlacklistState(id);
  state.slotRatings = loadSlotRatings(id);
  state.watchHistory = loadWatchHistory(id);
  state.statsCompareFriendIds = loadStatsCompareFriendIds(id);
  state.userStatus = loadUserStatus(id);
  state.registeredAt = ensureRegisteredAt(Date.now(), id);
  state.lastActiveAt = touchLastActiveAt(Date.now(), id);
  state.customActivity = loadCustomActivity(id);
  state.customActivityColor = loadCustomActivityColor(id);
  state.isIdle = false;
  if (state.userStatus === CUSTOM_USER_STATUS && !state.customActivity) {
    state.userStatus = saveUserStatus(DEFAULT_USER_STATUS, id);
  }
}

export function hydrateAppState(state) {
  restoreLanguage();
  state.activeAccountId = loadActiveAccountId();
  setCurrentStorageAccountId(state.activeAccountId);
  state.accountSlotFolders = loadAllAccountSlotFolders(LOCAL_ACCOUNT_IDS);
  state.slotComments = loadSlotComments();

  const savedNick = loadSavedNickname();
  let primaryAvatar = '';
  const urlAvatar = readAvatarUrlFromLocation();
  if (urlAvatar) {
    primaryAvatar = saveAvatarToStorage(urlAvatar);
  } else {
    const savedAvatar = loadSavedAvatar();
    if (savedAvatar) {
      primaryAvatar = savedAvatar;
      if (isExternalHttpUrl(savedAvatar)) {
        syncAvatarUrlToLocation(savedAvatar);
      }
    }
  }

  state.accounts = loadAccountsData({
    nickname: savedNick || 'Гость',
    avatarUrl: primaryAvatar,
  });
  loadAccountScopedState(state, state.activeAccountId);
  syncActiveAccountToProfile(state);
  state.peopleState = loadPeopleState();
}

export function initIdlePresenceWatcher(state, onPresenceChange) {
  if (typeof window === 'undefined') return;
  let idleTimerId = 0;
  let lastResetAt = 0;

  function scheduleIdleTimeout() {
    if (idleTimerId) window.clearTimeout(idleTimerId);
    idleTimerId = window.setTimeout(() => {
      idleTimerId = 0;
      if (state.userStatus === 'invisible') return;
      if (!state.isIdle) {
        state.isIdle = true;
        onPresenceChange();
      }
    }, IDLE_TIMEOUT_MS);
  }

  function handleUserActivity() {
    const now = Date.now();
    if (state.isIdle) {
      state.isIdle = false;
      state.lastActiveAt = touchLastActiveAt(now);
      lastResetAt = now;
      scheduleIdleTimeout();
      onPresenceChange();
      return;
    }
    if (now - lastResetAt < 500) return;
    lastResetAt = now;
    scheduleIdleTimeout();
  }

  ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'pointerdown'].forEach(
    (evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    }
  );

  scheduleIdleTimeout();
}
