import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSlots } from './helpers.js';
import {
  createInitialAppState,
  hasCommentsByAccount,
  hydrateAppState,
  isAccountEmpty,
} from '../js/appState.js';
import { PRIMARY_ACCOUNT_ID } from '../js/people/accountsStore.js';
import {
  loadBlacklistState,
  saveBlacklistState,
} from '../js/profile/blacklistStorage.js';
import { collectUserComments } from '../js/profile/commentsHistory.js';
import {
  addCustomFolder,
  loadCustomFolders,
  saveCustomFolders,
} from '../js/profile/customFolders.js';
import {
  applyCustomBackground,
  loadSlotComments,
  loadSlotRatings,
  saveSlotComments,
  saveSlotFolders,
  saveSlotRatings,
} from '../js/storage.js';
import { applyAccent } from '../js/theme/accents.js';
import { applyGradientMode, loadGradientState } from '../js/theme/gradientEngine.js';
import { applyShapeMode } from '../js/theme/shapeMode.js';
import {
  getAccountStorageKey,
  setCurrentStorageAccountId,
} from '../js/utils/accountScope.js';

function withMockLocalStorage(fn: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const originalStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, String(val));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  try {
    setCurrentStorageAccountId(PRIMARY_ACCOUNT_ID);
    fn(store);
  } finally {
    setCurrentStorageAccountId(PRIMARY_ACCOUNT_ID);
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
}

test('account storage keys keep primary account backwards-compatible', () => {
  assert.equal(
    getAccountStorageKey('anime_accent', PRIMARY_ACCOUNT_ID),
    'anime_accent'
  );
});

test('primary account hydrates cleanly, tracks emptiness, and persists preferences and comments', () => {
  withMockLocalStorage((store) => {
    const slots = createInitialSlots(5);
    const state: Record<string, any> = createInitialAppState();
    hydrateAppState(state);

    assert.equal(state.activeAccountId, PRIMARY_ACCOUNT_ID);
    assert.equal(state.accounts.length, 1);
    assert.equal(isAccountEmpty(state, PRIMARY_ACCOUNT_ID), true);
    assert.equal(hasCommentsByAccount(state.slotComments, PRIMARY_ACCOUNT_ID), false);

    applyAccent('crimson');
    applyShapeMode('oval');
    applyGradientMode({ enabled: true, color1: 'crimson', color2: 'blue', finish: 'chrome' });
    state.customBgUrl = applyCustomBackground('https://example.com/bg1.jpg');
    state.blacklist = saveBlacklistState({ genres: ['Экшен'], tags: [] });
    const folderRes = addCustomFolder([], 'Любимое 2026', 1000, '#06B6D4');
    state.customFolders = saveCustomFolders(folderRes.folders);
    state.slotFolders = saveSlotFolders({ 1: 'watching' }, PRIMARY_ACCOUNT_ID);
    state.accountSlotFolders[PRIMARY_ACCOUNT_ID] = state.slotFolders;
    state.slotRatings = saveSlotRatings({ 1: 4.5 }, PRIMARY_ACCOUNT_ID);

    state.slotComments = saveSlotComments({
      1: [
        {
          id: 'c_self_1',
          slotId: 1,
          authorId: PRIMARY_ACCOUNT_ID,
          author: 'Гость',
          avatarUrl: '',
          date: '02.12.2026',
          time: '09:00',
          createdAt: 1000,
          text: 'Комментарий от профиля',
        },
      ],
    });

    assert.equal(isAccountEmpty(state, PRIMARY_ACCOUNT_ID), false);
    assert.equal(hasCommentsByAccount(state.slotComments, PRIMARY_ACCOUNT_ID), true);
    assert.equal(collectUserComments(state.slotComments, slots, PRIMARY_ACCOUNT_ID).length, 1);
    assert.equal((loadSlotComments() as Record<number, unknown[]>)[1].length, 1);
    assert.equal(loadGradientState().enabled, true);
    assert.equal(store.get('anime_accent'), 'crimson');
    assert.equal(store.get('anime_shape_mode'), 'oval');

    const rehydrated: Record<string, any> = createInitialAppState();
    hydrateAppState(rehydrated);
    assert.equal(rehydrated.customBgUrl, 'https://example.com/bg1.jpg');
    assert.deepEqual(loadBlacklistState(PRIMARY_ACCOUNT_ID), { genres: ['Экшен'], tags: [] });
    assert.equal(loadCustomFolders(PRIMARY_ACCOUNT_ID).length, 1);
    assert.deepEqual(loadSlotRatings(PRIMARY_ACCOUNT_ID), { 1: 4.5 });
  });
});
