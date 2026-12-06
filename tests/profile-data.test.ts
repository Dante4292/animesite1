import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSlots } from './helpers.js';
import {
  collectUserComments,
  filterUserCommentsByTitle,
  removeUserComment,
} from '../js/profile/commentsHistory.js';
import { clearWatchHistoryEntries, recordWatchHistoryEntry, removeWatchHistoryEntry } from '../js/profile/watchHistory.js';
import {
  AUTH_SUPPRESS_STORAGE_KEY,
  isAuthModalSuppressed,
  normalizeAuthTab,
  setAuthModalSuppressed,
  validateAuthCredentials,
  validatePasswordResetEmail,
} from '../js/modals/authModal.js';
import {
  createDefaultPrivacyState,
  isFolderHidden,
  normalizePrivacyState,
  toggleHiddenFolder,
} from '../js/pages/privacyPage.js';
import { removeHiddenFolderKey } from '../js/profile/privacyStorage.js';
import {
  CUSTOM_FOLDERS_STORAGE_KEY,
  DEFAULT_CUSTOM_FOLDER_COLOR,
  addCustomFolder,
  clearCustomFolders,
  getAllFolders,
  loadCustomFolders,
  normalizeFolderColor,
  removeCustomFolder,
  saveCustomFolders,
  updateCustomFolderColor,
} from '../js/profile/customFolders.js';
import { SETTINGS_AREAS } from '../js/pages/settingsPage.js';
import {
  BLACKLIST_STORAGE_KEY,
  clearBlacklistState,
  countBlacklistedItems,
  createDefaultBlacklistState,
  filterOutBlacklistedSlots,
  isSlotBlacklisted,
  loadBlacklistState,
  normalizeBlacklistState,
  saveBlacklistState,
  toggleBlacklistedGenre,
  toggleBlacklistedTag,
} from '../js/profile/blacklistStorage.js';

test('collectUserComments collects comments with slot titles sorted newest-first', () => {
  const slots = createInitialSlots(5);
  const collected = collectUserComments(
    {
      2: [
        {
          id: 'c_old',
          author: 'Гость',
          date: '22.11.2026',
          time: '10:00',
          createdAt: 1000,
          text: 'Первый комментарий',
        },
      ],
      4: [
        {
          id: 'c_new',
          author: 'Гость',
          date: '22.11.2026',
          time: '10:05',
          createdAt: 2000,
          text: 'Второй комментарий',
        },
      ],
    },
    slots
  );

  assert.equal(collected.length, 2);
  assert.equal(collected[0].id, 'c_new');
  assert.equal(collected[0].slotId, 4);
  assert.equal(collected[0].slotTitle, 'Тайтл #4');
  assert.equal(typeof collected[0].poster, 'string');
  assert.equal(collected[1].id, 'c_old');
  assert.equal(collected[1].slotId, 2);

  assert.equal(filterUserCommentsByTitle(collected, '').length, 2);
  const byTitle = filterUserCommentsByTitle(collected, 'тайтл #4');
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, 'c_new');
  assert.equal(filterUserCommentsByTitle(collected, 'несуществующее').length, 0);

  const afterRemove = removeUserComment(
    {
      2: [{ id: 'c_old', text: 'Первый' }],
      4: [{ id: 'c_new', text: 'Второй' }],
    },
    4,
    'c_new'
  );
  assert.equal(afterRemove[4], undefined);
  assert.equal(afterRemove[2].length, 1);
});

test('watchHistory records deduplicated entries newest-first and removes/clears independently', () => {
  const slots = createInitialSlots(5);
  let history = recordWatchHistoryEntry([], slots[0], new Date(1000));
  history = recordWatchHistoryEntry(history, slots[2], new Date(2000));
  assert.deepEqual(
    history.map((e) => e.slotId),
    [3, 1]
  );

  history = recordWatchHistoryEntry(history, slots[0], new Date(3000));
  assert.deepEqual(
    history.map((e) => e.slotId),
    [1, 3]
  );

  history = removeWatchHistoryEntry(history, 1);
  assert.deepEqual(
    history.map((e) => e.slotId),
    [3]
  );

  history = clearWatchHistoryEntries();
  assert.deepEqual(history, []);
});

test('authModal validates login/register credentials, password confirmation, and forgot-password email', () => {
  assert.equal(normalizeAuthTab('register'), 'register');
  assert.equal(normalizeAuthTab('anything'), 'login');

  const invalidEmail = validateAuthCredentials({
    mode: 'login',
    nickname: '',
    email: 'invalid',
    password: 'secret',
  });
  assert.equal(invalidEmail.valid, false);

  const invalidRegisterNick = validateAuthCredentials({
    mode: 'register',
    nickname: 'A',
    email: 'user@example.com',
    password: 'secret',
    confirmPassword: 'secret',
  });
  assert.equal(invalidRegisterNick.valid, false);

  const mismatchedRegister = validateAuthCredentials({
    mode: 'register',
    nickname: 'Otaku',
    email: 'user@example.com',
    password: 'secret',
    confirmPassword: 'different',
  });
  assert.equal(mismatchedRegister.valid, false);
  assert.equal(mismatchedRegister.error, 'Пароли не совпадают.');

  const validRegister = validateAuthCredentials({
    mode: 'register',
    nickname: 'Otaku',
    email: 'user@example.com',
    password: 'secret',
    confirmPassword: 'secret',
  });
  assert.equal(validRegister.valid, true);
  assert.equal(validRegister.user?.nickname, 'Otaku');

  const validLogin = validateAuthCredentials({
    mode: 'login',
    nickname: '',
    email: 'otaku@example.com',
    password: 'password123',
  });
  assert.equal(validLogin.valid, true);
  assert.equal(validLogin.user?.nickname, 'otaku');

  assert.equal(validatePasswordResetEmail('bad-email').valid, false);
  assert.equal(validatePasswordResetEmail('otaku@example.com').valid, true);
});

test('authModal suppression preference safely handles missing and mocked localStorage', () => {
  assert.equal(isAuthModalSuppressed(), false);

  const store = new Map<string, string>();
  const originalStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, val);
    },
  };
  try {
    assert.equal(isAuthModalSuppressed(), false);
    assert.equal(setAuthModalSuppressed(true), true);
    assert.equal(store.get(AUTH_SUPPRESS_STORAGE_KEY), '1');
    assert.equal(isAuthModalSuppressed(), true);
    assert.equal(setAuthModalSuppressed(false), false);
    assert.equal(store.get(AUTH_SUPPRESS_STORAGE_KEY), '0');
    assert.equal(isAuthModalSuppressed(), false);
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});

test('privacyPage initializes defaults, normalizes partial updates, and toggles hidden profile folders', () => {
  const defaults = createDefaultPrivacyState();
  assert.deepEqual(defaults, {
    showProfile: true,
    allowProfileComments: true,
    hideProfileComments: false,
    hideAllBookmarks: false,
    hideWatchHistory: false,
    showOnlineStatus: true,
    showRegistrationDate: true,
    showLastActive: true,
    notifyUpdates: false,
    notifyNews: false,
    hiddenFolders: [],
  });

  const normalized = normalizePrivacyState({
    showProfile: false,
    allowProfileComments: 'bad',
    hideProfileComments: true,
    hideAllBookmarks: 'invalid',
    hideWatchHistory: true,
    showOnlineStatus: 123,
    showRegistrationDate: false,
    showLastActive: 'invalid',
    notifyUpdates: true,
    notifyNews: 'yes',
    hiddenFolders: ['dropped', ' dropped ', '', 'custom_1'],
  });
  assert.deepEqual(normalized, {
    showProfile: false,
    allowProfileComments: true,
    hideProfileComments: true,
    hideAllBookmarks: false,
    hideWatchHistory: true,
    showOnlineStatus: true,
    showRegistrationDate: false,
    showLastActive: true,
    notifyUpdates: true,
    notifyNews: false,
    hiddenFolders: ['dropped', 'custom_1'],
  });

  assert.equal(isFolderHidden(normalized, 'dropped'), true);
  assert.equal(isFolderHidden(normalized, 'completed'), false);

  const toggledOn = toggleHiddenFolder(normalized, 'completed');
  assert.deepEqual(toggledOn.hiddenFolders, ['dropped', 'custom_1', 'completed']);

  const toggledOff = toggleHiddenFolder(toggledOn, 'dropped');
  assert.deepEqual(toggledOff.hiddenFolders, ['custom_1', 'completed']);

  const pruned = removeHiddenFolderKey(toggledOff, 'custom_1');
  assert.deepEqual(pruned.hiddenFolders, ['completed']);
});

test('privacy visibility hides profile, bookmarks, comments, and folders from visitors but never from owner', async () => {
  const {
    resolveProfileVisibilityForVisitor,
    filterVisibleFoldersForVisitor,
    filterVisibleSlotFoldersForVisitor,
    getPrivacyStorageKey,
  } = await import('../js/profile/privacyStorage.js');

  assert.equal(getPrivacyStorageKey('__self__'), 'anime_privacy_settings');
  assert.equal(getPrivacyStorageKey('account_2'), 'anime_privacy_settings_account_2');

  const strictPrivacy = normalizePrivacyState({
    showProfile: false,
    allowProfileComments: false,
    hideProfileComments: true,
    hideAllBookmarks: true,
    hiddenFolders: ['watching', 'dropped'],
  });

  const ownerVis = resolveProfileVisibilityForVisitor(strictPrivacy, { isOwner: true });
  assert.deepEqual(ownerVis, {
    canViewProfile: true,
    canViewBookmarks: true,
    canViewComments: true,
    canLeaveComments: true,
    hiddenFolderKeys: [],
  });

  const visitorPrivate = resolveProfileVisibilityForVisitor(strictPrivacy, { isOwner: false });
  assert.equal(visitorPrivate.canViewProfile, false);
  assert.equal(visitorPrivate.canViewBookmarks, false);
  assert.equal(visitorPrivate.canViewComments, false);

  const folders = [
    { key: 'watching', label: 'Смотрю' },
    { key: 'completed', label: 'Просмотрено' },
    { key: 'dropped', label: 'Брошено' },
  ];
  const slotFolders = { 1: 'watching', 2: 'completed', 3: 'dropped' };

  assert.equal(filterVisibleFoldersForVisitor(folders, strictPrivacy, { isOwner: true }).length, 3);
  assert.deepEqual(
    filterVisibleSlotFoldersForVisitor(slotFolders, strictPrivacy, { isOwner: true }),
    slotFolders
  );

  const hiddenBookmarksPrivacy = normalizePrivacyState({
    showProfile: true,
    hideAllBookmarks: true,
  });
  assert.deepEqual(
    filterVisibleFoldersForVisitor(folders, hiddenBookmarksPrivacy, { isOwner: false }),
    []
  );
  assert.deepEqual(
    filterVisibleSlotFoldersForVisitor(slotFolders, hiddenBookmarksPrivacy, { isOwner: false }),
    {}
  );

  const partialPrivacy = normalizePrivacyState({
    showProfile: true,
    hideAllBookmarks: false,
    hiddenFolders: ['watching', 'dropped'],
  });
  assert.deepEqual(
    filterVisibleFoldersForVisitor(folders, partialPrivacy, { isOwner: false }).map((f) => f.key),
    ['completed']
  );
  assert.deepEqual(
    filterVisibleSlotFoldersForVisitor(slotFolders, partialPrivacy, { isOwner: false }),
    { 2: 'completed' }
  );
});

test('blacklistStorage permanently toggles genres/tags, filters matching slots, migrates legacy terms, and persists in localStorage', () => {
  assert.ok(SETTINGS_AREAS.some((area) => area.key === 'blacklist'));
  assert.equal(
    SETTINGS_AREAS.some((area) => area.key === 'danger'),
    false
  );

  let bl: { genres: string[]; tags: string[] } = createDefaultBlacklistState();
  assert.equal(countBlacklistedItems(bl), 0);

  bl = toggleBlacklistedGenre(bl, 'Экшен');
  bl = toggleBlacklistedTag(bl, 'Исекай');
  assert.deepEqual(bl, { genres: ['Экшен'], tags: ['Исекай'] });
  assert.equal(countBlacklistedItems(bl), 2);

  const norm = normalizeBlacklistState({
    genres: ['Экшен', ' Экшен ', '', 'Киберпанк'],
    tags: ['Исекай', 'Магия', 'Исекай', 'Сёнэн', 'Война'],
  });
  assert.deepEqual(norm, {
    genres: ['Экшен', 'Сёнен'],
    tags: ['Киберпанк', 'Исекай', 'Магия', 'Военное'],
  });

  const slots: Array<Record<string, unknown>> = createInitialSlots(4);
  slots[0].genres = ['Экшен', 'Драма'];
  slots[1].tags = ['Исекай'];
  slots[2].genres = ['Комедия', 'Сёнен'];
  slots[2].tags = ['Школа'];
  slots[3].genres = [];

  assert.equal(isSlotBlacklisted(slots[0], bl), true);
  assert.equal(isSlotBlacklisted(slots[1], bl), true);
  assert.equal(isSlotBlacklisted(slots[2], bl), false);

  const visible = filterOutBlacklistedSlots(slots, bl);
  assert.deepEqual(
    visible.map((s: Record<string, unknown>) => s.id),
    [3, 4]
  );

  bl = toggleBlacklistedGenre(bl, 'Экшен');
  assert.deepEqual(bl, { genres: [], tags: ['Исекай'] });

  const store = new Map<string, string>();
  const originalStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, val);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  try {
    saveBlacklistState(bl);
    assert.ok(store.has(BLACKLIST_STORAGE_KEY));
    assert.deepEqual(loadBlacklistState(), {
      genres: [],
      tags: ['Исекай'],
    });

    const cleared = clearBlacklistState();
    assert.deepEqual(cleared, { genres: [], tags: [] });
    assert.deepEqual(loadBlacklistState(), { genres: [], tags: [] });
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});

test('customFolders adds with custom colors, prevents duplicates, updates color, removes, combines with default folders, and persists', () => {
  let folders: Array<{ key: string; label: string; color: string; isCustom: boolean }> = [];

  assert.equal(normalizeFolderColor('#06b6d4'), '#06B6D4');
  assert.equal(normalizeFolderColor('not-a-color'), DEFAULT_CUSTOM_FOLDER_COLOR);

  const emptyErr = addCustomFolder(folders, '   ');
  assert.ok(emptyErr.error);
  assert.equal(emptyErr.created, null);

  const dupDefault = addCustomFolder(folders, 'Просмотрено');
  assert.ok(dupDefault.error);

  const added1 = addCustomFolder(folders, 'Пересмотреть зимой', 1000, '#06b6d4');
  assert.equal(added1.error, '');
  assert.equal(added1.created?.label, 'Пересмотреть зимой');
  assert.equal(added1.created?.color, '#06B6D4');
  folders = added1.folders;

  const recolored = updateCustomFolderColor(folders, folders[0].key, '#f97316');
  assert.equal(recolored[0].color, '#F97316');
  folders = recolored;

  const dupCustom = addCustomFolder(folders, 'пересмотреть зимой', 2000);
  assert.ok(dupCustom.error);

  const all = getAllFolders(folders);
  assert.equal(all.length, 6);
  assert.equal(all[5].label, 'Пересмотреть зимой');
  assert.equal(all[5].color, '#F97316');
  assert.equal(all[5].isCustom, true);

  const store = new Map<string, string>();
  const originalStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, val);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  try {
    saveCustomFolders(folders);
    assert.ok(store.has(CUSTOM_FOLDERS_STORAGE_KEY));
    const loaded = loadCustomFolders();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].label, 'Пересмотреть зимой');
    assert.equal(loaded[0].color, '#F97316');

    const afterRemove = removeCustomFolder(loaded, loaded[0].key);
    assert.deepEqual(afterRemove, []);

    assert.deepEqual(clearCustomFolders(), []);
    assert.deepEqual(loadCustomFolders(), []);
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});
