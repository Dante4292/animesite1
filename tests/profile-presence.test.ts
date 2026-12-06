import test from 'node:test';
import assert from 'node:assert/strict';
import { t } from '../js/i18n/index.js';
import {
  buildUrlWithAvatarParam,
  isExternalHttpUrl,
  isSafeRasterDataUrl,
  readAvatarUrlFromLocation,
  sanitizeAvatarUrl,
} from '../js/profile/avatarUrl.js';
import {
  DEFAULT_USER_STATUS,
  USER_STATUS_OPTIONS,
  USER_STATUS_STORAGE_KEY,
  clearUserStatus,
  getUserStatusMeta,
  loadUserStatus,
  normalizeUserStatus,
  saveUserStatus,
} from '../js/profile/userStatus.js';
import {
  IDLE_STATUS_COLOR,
  IDLE_TIMEOUT_MS,
  MAX_CUSTOM_ACTIVITY_LENGTH,
  USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY,
  USER_CUSTOM_ACTIVITY_STORAGE_KEY,
  clearCustomActivity,
  clearCustomActivityColor,
  ensureRegisteredAt,
  formatProfileTimestamp,
  isUserIdle,
  loadCustomActivity,
  loadCustomActivityColor,
  loadLastActiveAt,
  loadRegisteredAt,
  normalizeCustomActivity,
  normalizeCustomActivityColor,
  resetLastActiveAt,
  resetRegisteredAt,
  resolveEffectivePresence,
  saveCustomActivity,
  saveCustomActivityColor,
  shouldShowLastActive,
  shouldShowRegistrationDate,
  touchLastActiveAt,
} from '../js/profile/userActivity.js';
import {
  MAX_NICKNAME_HISTORY,
  NICKNAME_HISTORY_STORAGE_KEY,
  clearNicknameHistory,
  loadNicknameHistory,
  normalizeNicknameHistory,
  recordNicknameChange,
  saveNicknameHistory,
} from '../js/profile/nicknameHistory.js';

test('nicknameHistory records changes newest-first, ignores unchanged names, caps length, and persists cleanly', () => {
  let history = recordNicknameChange([], 'Гость', 'Гость', new Date(1000));
  assert.equal(history.length, 0);

  history = recordNicknameChange(history, 'Гость', '   ', new Date(1000));
  assert.equal(history.length, 0);

  history = recordNicknameChange(history, 'Гость', 'Акира', new Date(1000));
  history = recordNicknameChange(history, 'Акира', 'Спайк', new Date(2000));
  assert.equal(history.length, 2);
  assert.equal(history[0].from, 'Акира');
  assert.equal(history[0].to, 'Спайк');
  assert.equal(history[1].from, 'Гость');
  assert.equal(history[1].to, 'Акира');

  let capped: Array<Record<string, unknown>> = [];
  for (let i = 0; i < MAX_NICKNAME_HISTORY + 5; i += 1) {
    capped = recordNicknameChange(capped, `User${i}`, `User${i + 1}`, new Date(3000 + i));
  }
  assert.equal(capped.length, MAX_NICKNAME_HISTORY);

  assert.equal(
    normalizeNicknameHistory([
      { id: 'n1', from: 'A', to: 'B', date: '24.11.2026', time: '12:00', changedAt: 10 },
      { id: 'n1', from: 'A', to: 'B', date: '24.11.2026', time: '12:00', changedAt: 10 },
      { id: 'n2', from: 'Same', to: 'Same' },
      null,
    ]).length,
    1
  );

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
    saveNicknameHistory(history);
    assert.ok(store.has(NICKNAME_HISTORY_STORAGE_KEY));
    const loaded = loadNicknameHistory();
    assert.equal(loaded.length, 2);
    assert.equal(loaded[0].to, 'Спайк');

    const cleared = clearNicknameHistory();
    assert.deepEqual(cleared, []);
    assert.equal(loadNicknameHistory().length, 0);
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});

test('userStatus supports online, invisible, and custom modes and falls back dnd to online', () => {
  assert.deepEqual(
    USER_STATUS_OPTIONS.map((item) => item.key),
    ['online', 'invisible']
  );
  assert.equal(DEFAULT_USER_STATUS, 'online');
  assert.equal(normalizeUserStatus('dnd'), 'online');
  assert.equal(normalizeUserStatus('custom'), 'custom');
  assert.equal(normalizeUserStatus('INVISIBLE'), 'invisible');
  assert.equal(normalizeUserStatus('away'), 'online');
  assert.equal(getUserStatusMeta('online').label, 'В сети');
  assert.equal(getUserStatusMeta('custom').label, 'Своя активность');
  assert.equal(getUserStatusMeta('dnd').label, 'В сети');
  assert.equal(getUserStatusMeta('invisible').label, 'Невидимка');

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
    assert.equal(loadUserStatus(), 'online');
    assert.equal(saveUserStatus('dnd'), 'online');
    assert.equal(store.get(USER_STATUS_STORAGE_KEY), 'online');
    assert.equal(saveUserStatus('invisible'), 'invisible');
    assert.equal(loadUserStatus(), 'invisible');
    assert.equal(clearUserStatus(), 'online');
    assert.equal(loadUserStatus(), 'online');
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});

test('avatarUrl sanitizes GIF/image URLs and safely syncs external avatar URL to browser query string', () => {
  const gifUrl = 'https://media.giphy.com/media/abc123/giphy.gif';
  assert.equal(isExternalHttpUrl(gifUrl), true);
  assert.equal(sanitizeAvatarUrl(gifUrl), gifUrl);

  const safeDataGif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  assert.equal(isSafeRasterDataUrl(safeDataGif), true);
  assert.equal(sanitizeAvatarUrl(safeDataGif), safeDataGif);

  assert.equal(sanitizeAvatarUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeAvatarUrl('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(sanitizeAvatarUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeAvatarUrl('ftp://example.com/avatar.gif'), '');

  assert.equal(
    readAvatarUrlFromLocation(`?avatar=${encodeURIComponent(gifUrl)}`),
    gifUrl
  );
  assert.equal(readAvatarUrlFromLocation('?avatar=javascript:alert(1)'), '');
  assert.equal(
    readAvatarUrlFromLocation(`?avatar=${encodeURIComponent(safeDataGif)}`),
    ''
  );

  const withParam = buildUrlWithAvatarParam('http://localhost:3000/?foo=1', gifUrl);
  assert.ok(withParam.includes('foo=1'));
  const parsedWithParam = new URL(withParam, 'http://localhost:3000');
  assert.equal(
    readAvatarUrlFromLocation(parsedWithParam.search),
    gifUrl
  );

  const clearedParam = buildUrlWithAvatarParam(parsedWithParam.href, '');
  const parsedCleared = new URL(clearedParam, 'http://localhost:3000');
  assert.equal(parsedCleared.searchParams.get('avatar'), null);
  assert.equal(parsedCleared.searchParams.get('foo'), '1');
});

test('userActivity tracks registration/last-active timestamps, custom activity & color, and restores avatar URL label/placeholder', () => {
  assert.equal(
    t('profile.avatarUrlLabel', {}, 'ru'),
    'Ссылка на аватарку (PNG, JPG, GIF)'
  );
  assert.equal(
    t('profile.avatarUrlLabel', {}, 'en'),
    'Avatar URL (PNG, JPG, GIF)'
  );
  assert.equal(t('profile.avatarUrlPlaceholder', {}, 'ru'), 'URL');
  assert.equal(t('profile.avatarUrlPlaceholder', {}, 'en'), 'URL');

  const longText = '   Смотрю   Акиру   ' + 'а'.repeat(80);
  const normalized = normalizeCustomActivity(longText);
  assert.equal(normalized.length, MAX_CUSTOM_ACTIVITY_LENGTH);
  assert.ok(normalized.startsWith('Смотрю Акиру '));
  assert.equal(normalizeCustomActivity('   \n\t  '), '');

  assert.equal(normalizeCustomActivityColor('#0af'), '#00AAFF');
  assert.equal(normalizeCustomActivityColor('ff5500'), '#FF5500');
  assert.equal(normalizeCustomActivityColor('not-a-color'), '');

  const sampleMs = new Date(2026, 10, 25, 9, 5).getTime();
  assert.equal(formatProfileTimestamp(sampleMs, 'ru'), '25.11.2026, 09:05');
  assert.equal(formatProfileTimestamp(sampleMs, 'en'), 'Nov 25, 2026, 09:05');

  assert.equal(
    shouldShowRegistrationDate({ privacyState: { showRegistrationDate: true } }),
    true
  );
  assert.equal(
    shouldShowRegistrationDate({ privacyState: { showRegistrationDate: false } }),
    false
  );
  assert.equal(
    shouldShowLastActive({
      userStatus: 'online',
      privacyState: { showLastActive: true },
    }),
    true
  );
  assert.equal(
    shouldShowLastActive({
      userStatus: 'custom',
      privacyState: { showLastActive: true },
    }),
    true
  );
  assert.equal(
    shouldShowLastActive({
      userStatus: 'invisible',
      privacyState: { showLastActive: true },
    }),
    false
  );
  assert.equal(
    shouldShowLastActive({
      userStatus: 'online',
      privacyState: { showLastActive: false },
    }),
    false
  );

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
    assert.equal(loadRegisteredAt(), null);
    assert.equal(ensureRegisteredAt(sampleMs), sampleMs);
    assert.equal(ensureRegisteredAt(sampleMs + 50000), sampleMs);
    assert.equal(loadRegisteredAt(), sampleMs);

    assert.equal(touchLastActiveAt(sampleMs + 60000), sampleMs + 60000);
    assert.equal(loadLastActiveAt(), sampleMs + 60000);

    assert.equal(loadCustomActivity(), '');
    assert.equal(saveCustomActivity('  Смотрю   Триган  '), 'Смотрю Триган');
    assert.equal(store.get(USER_CUSTOM_ACTIVITY_STORAGE_KEY), 'Смотрю Триган');
    assert.equal(loadCustomActivity(), 'Смотрю Триган');

    assert.equal(loadCustomActivityColor(), '');
    assert.equal(saveCustomActivityColor('#00d4ff'), '#00D4FF');
    assert.equal(store.get(USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY), '#00D4FF');
    assert.equal(loadCustomActivityColor(), '#00D4FF');

    assert.equal(clearCustomActivity(), '');
    assert.equal(loadCustomActivity(), '');
    assert.equal(clearCustomActivityColor(), '');
    assert.equal(loadCustomActivityColor(), '');
    assert.equal(resetRegisteredAt(), null);
    assert.equal(resetLastActiveAt(), null);
  } finally {
    if (originalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = originalStorage;
    }
  }
});

test('userActivity transitions online and custom activity to yellow idle status after 2 minutes while keeping invisible unchanged', () => {
  assert.equal(IDLE_TIMEOUT_MS, 120000);
  assert.equal(IDLE_STATUS_COLOR, '#EAB308');
  assert.equal(t('profile.statusIdle', {}, 'ru'), 'Неактивен');
  assert.equal(t('profile.statusIdle', {}, 'en'), 'Inactive');

  const start = 1_700_000_000_000;
  assert.equal(
    isUserIdle({ lastInteractionAt: start, now: start + 60000, userStatus: 'online' }),
    false
  );
  assert.equal(
    isUserIdle({ lastInteractionAt: start, now: start + 120000, userStatus: 'online' }),
    true
  );
  assert.equal(
    isUserIdle({ lastInteractionAt: start, now: start + 120000, userStatus: 'custom' }),
    true
  );
  assert.equal(
    isUserIdle({ lastInteractionAt: start, now: start + 300000, userStatus: 'invisible' }),
    false
  );

  const onlineIdle = resolveEffectivePresence({
    userStatus: 'online',
    isIdle: true,
  });
  assert.deepEqual(onlineIdle, {
    status: 'idle',
    dotStatus: 'idle',
    isIdle: true,
    isCustom: false,
    color: '#EAB308',
  });

  const customIdle = resolveEffectivePresence({
    userStatus: 'custom',
    customActivity: 'Смотрю Акиру',
    customActivityColor: '#00D4FF',
    isIdle: true,
  });
  assert.deepEqual(customIdle, {
    status: 'idle',
    dotStatus: 'idle',
    isIdle: true,
    isCustom: true,
    color: '#EAB308',
  });

  const customActive = resolveEffectivePresence({
    userStatus: 'custom',
    customActivity: 'Смотрю Акиру',
    customActivityColor: '#00D4FF',
    isIdle: false,
  });
  assert.deepEqual(customActive, {
    status: 'custom',
    dotStatus: 'custom',
    isIdle: false,
    isCustom: true,
    color: '#00D4FF',
  });

  const invisibleIdle = resolveEffectivePresence({
    userStatus: 'invisible',
    isIdle: true,
  });
  assert.deepEqual(invisibleIdle, {
    status: 'invisible',
    dotStatus: 'invisible',
    isIdle: false,
    isCustom: false,
    color: '',
  });
});
