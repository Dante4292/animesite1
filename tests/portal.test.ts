import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFolderStats,
  createInitialSlots,
  pickRandomSlotId,
  searchSlots,
} from '../js/slotsData.js';
import {
  YEAR_MAX,
  YEAR_MIN,
  createDefaultFilterState,
  cycleGenreState,
  filterCatalogSlots,
  getGenreState,
} from '../js/filters/index.js';
import {
  ACCENT_OPTIONS,
  CORE_ACCENT_OPTIONS,
  DEFAULT_ACCENT,
  EXTRA_ACCENT_OPTIONS,
  computeHoverHex,
  getAccentContrastForHex,
  isCustomHexAccent,
  isExtraAccent,
  normalizeAccent,
  normalizeHexAccent,
} from '../js/theme/accents.js';

test('ACCENT_OPTIONS provides 3 core + 7 extra dark-theme accents plus single custom HEX support', () => {
  const coreKeys = CORE_ACCENT_OPTIONS.map((item) => item.key);
  assert.deepEqual(coreKeys, ['crimson', 'aquamarine', 'purple']);

  const extraKeys = EXTRA_ACCENT_OPTIONS.map((item) => item.key);
  assert.deepEqual(extraKeys, [
    'orange',
    'blue',
    'yellow',
    'gray',
    'white',
    'olive',
    'soft-pink',
  ]);

  assert.equal(ACCENT_OPTIONS.length, 10);
  assert.equal(DEFAULT_ACCENT, 'purple');
  assert.equal(isExtraAccent('orange'), true);
  assert.equal(isExtraAccent('blue'), true);
  assert.equal(isExtraAccent('yellow'), true);
  assert.equal(isExtraAccent('crimson'), false);
  assert.equal(isExtraAccent('aquamarine'), false);
  assert.equal(isExtraAccent('purple'), false);
  assert.equal(normalizeAccent('aquamarine'), 'aquamarine');
  assert.equal(normalizeAccent('soft-pink'), 'soft-pink');
  assert.equal(normalizeAccent('lime'), 'purple');
  assert.equal(normalizeAccent('cream'), 'purple');
  assert.equal(normalizeAccent('chocolate'), 'purple');
  assert.equal(normalizeAccent('red'), 'purple');
  assert.equal(normalizeAccent('unknown'), 'purple');

  assert.equal(normalizeHexAccent('ff2e88'), '#FF2E88');
  assert.equal(normalizeHexAccent('#12ab34'), '#12AB34');
  assert.equal(normalizeHexAccent('#123'), '');
  assert.equal(normalizeAccent('#ff2e88'), '#FF2E88');
  assert.equal(isCustomHexAccent('#FF2E88'), true);
  assert.equal(isCustomHexAccent('purple'), false);
  assert.equal(getAccentContrastForHex('#FFFFFF'), '#111114');
  assert.equal(getAccentContrastForHex('#111114'), '#FFFFFF');
  assert.equal(computeHoverHex('#FFFFFF'), '#D9D9D9');
});

test('createInitialSlots generates 30 empty template slots with correct poster paths', () => {
  const slots = createInitialSlots(30);
  assert.equal(slots.length, 30);
  assert.equal(slots[0].id, 1);
  assert.equal(slots[0].poster, 'assets/posters/1.jpg');
  assert.equal(slots[0].title, 'Тайтл #1');
  assert.equal(slots[29].id, 30);
  assert.equal(slots[29].poster, 'assets/posters/30.jpg');
  assert.equal(slots[29].title, 'Тайтл #30');
});

test('filterCatalogSlots returns all 30 slots when no filters are active', () => {
  const slots = createInitialSlots(30);
  const filters = createDefaultFilterState();
  assert.equal(filters.yearFrom, YEAR_MIN);
  assert.equal(filters.yearTo, YEAR_MAX);
  const res = filterCatalogSlots(slots, filters);
  assert.equal(res.length, 30);
});

test('cycleGenreState transitions none -> include -> exclude -> none', () => {
  let filters = createDefaultFilterState();
  assert.equal(getGenreState('Экшен', filters), 'none');

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'include');
  assert.deepEqual(filters.genresInclude, ['Экшен']);
  assert.deepEqual(filters.genresExclude, []);

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'exclude');
  assert.deepEqual(filters.genresInclude, []);
  assert.deepEqual(filters.genresExclude, ['Экшен']);

  filters = cycleGenreState('Экшен', filters);
  assert.equal(getGenreState('Экшен', filters), 'none');
  assert.deepEqual(filters.genresInclude, []);
  assert.deepEqual(filters.genresExclude, []);
});

test('filterCatalogSlots filters by included genres, excluded genres, year, and studio', () => {
  const slots: Array<Record<string, unknown>> = createInitialSlots(3);
  slots[0].year = 2020;
  slots[0].genres = ['Экшен', 'Фэнтези'];
  slots[0].type = 'Сериал';
  slots[0].status = 'Вышел';
  slots[0].ageRating = 'PG-13';
  slots[0].studio = 'Studio A';

  slots[1].year = 2024;
  slots[1].genres = ['Экшен', 'Комедия'];
  slots[1].type = 'Фильм';

  slots[2].year = 2022;
  slots[2].genres = ['Драма'];

  // Include Экшен, Exclude Комедия -> only slot 1 matches
  const incExc = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    genresInclude: ['Экшен'],
    genresExclude: ['Комедия'],
  });
  assert.equal(incExc.length, 1);
  assert.equal(incExc[0].id, 1);

  // Exclude only Драма -> slots 1 and 2 remain
  const onlyExclude = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    genresExclude: ['Драма'],
  });
  assert.deepEqual(
    onlyExclude.map((s: Record<string, unknown>) => s.id),
    [1, 2]
  );

  const byYear = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    yearFrom: 2023,
    yearTo: 2025,
  });
  assert.equal(byYear.length, 1);
  assert.equal(byYear[0].id, 2);

  const byStudio = filterCatalogSlots(slots, {
    ...createDefaultFilterState(),
    studio: 'Studio A',
  });
  assert.equal(byStudio.length, 1);
  assert.equal(byStudio[0].id, 1);
});

test('computeFolderStats starts at 0% everywhere when profile is empty and recalculates cleanly', () => {
  const emptyStats = computeFolderStats({});
  assert.equal(emptyStats.total, 0);
  assert.equal(emptyStats.gradient, 'conic-gradient(var(--border-color) 0% 100%)');
  emptyStats.segments.forEach((seg) => {
    assert.equal(seg.count, 0);
    assert.equal(seg.percent, 0);
  });

  const populated = computeFolderStats({
    1: 'completed',
    2: 'completed',
    3: 'planned',
    4: 'watching',
  });
  assert.equal(populated.total, 4);
  const completed = populated.segments.find((s) => s.key === 'completed');
  const planned = populated.segments.find((s) => s.key === 'planned');
  assert.equal(completed?.count, 2);
  assert.equal(completed?.percent, 50);
  assert.equal(planned?.count, 1);
  assert.equal(planned?.percent, 25);
  assert.ok(populated.gradient.includes('#8B5CF6 0.00% 50.00%'));
});

test('pickRandomSlotId and searchSlots work deterministically', () => {
  const slots = createInitialSlots(30);
  assert.equal(pickRandomSlotId(slots, () => 0), 1);
  assert.equal(pickRandomSlotId(slots, () => 0.99), 30);

  const found = searchSlots(slots, '15');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 15);
});

import {
  DEFAULT_SHAPE_MODE,
  SHAPE_MODE_OPTIONS,
  normalizeShapeMode,
} from '../js/theme/shapeMode.js';
import { collectUserComments } from '../js/profile/commentsHistory.js';
import {
  clearWatchHistoryEntries,
  recordWatchHistoryEntry,
  removeWatchHistoryEntry,
} from '../js/profile/watchHistory.js';

test('shapeMode supports rectangular and oval options and normalizes invalid keys', () => {
  assert.deepEqual(
    SHAPE_MODE_OPTIONS.map((item) => item.key),
    ['rectangular', 'oval']
  );
  assert.equal(DEFAULT_SHAPE_MODE, 'rectangular');
  assert.equal(normalizeShapeMode('oval'), 'oval');
  assert.equal(normalizeShapeMode('rectangular'), 'rectangular');
  assert.equal(normalizeShapeMode('circle'), 'rectangular');
});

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
  assert.equal(collected[1].id, 'c_old');
  assert.equal(collected[1].slotId, 2);
});

test('watchHistory records deduplicated entries newest-first and removes/clears independently', () => {
  const slots = createInitialSlots(5);
  let history = recordWatchHistoryEntry([], slots[0], new Date(1000));
  history = recordWatchHistoryEntry(history, slots[2], new Date(2000));
  assert.deepEqual(
    history.map((e) => e.slotId),
    [3, 1]
  );

  // Re-opening slot 1 moves it to the top without duplicating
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

import {
  normalizeAuthTab,
  validateAuthCredentials,
  validatePasswordResetEmail,
} from '../js/modals/authModal.js';
import {
  createDefaultPrivacyState,
  normalizePrivacyState,
} from '../js/pages/privacyPage.js';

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

test('privacyPage initializes defaults and normalizes partial updates', () => {
  const defaults = createDefaultPrivacyState();
  assert.deepEqual(defaults, {
    showProfile: true,
    hideDropped: false,
    allowProfileComments: true,
    hideWatchHistory: false,
    showOnlineStatus: true,
  });

  const normalized = normalizePrivacyState({
    showProfile: false,
    hideDropped: true,
    allowProfileComments: 'bad',
    hideWatchHistory: true,
    showOnlineStatus: 123,
  });
  assert.deepEqual(normalized, {
    showProfile: false,
    hideDropped: true,
    allowProfileComments: true,
    hideWatchHistory: true,
    showOnlineStatus: true,
  });
});

import {
  DEFAULT_GRADIENT_COLOR_1,
  DEFAULT_GRADIENT_COLOR_2,
  DEFAULT_GRADIENT_FINISH,
  GRADIENT_FINISH_MODES,
  buildGradientCss,
  createDefaultGradientState,
  getGradientContrast,
  normalizeGradientState,
} from '../js/theme/gradientMode.js';

test('gradientMode supports custom hex colors, 4 finish modes, normalization, and readable contrast', () => {
  const defaults = createDefaultGradientState();
  assert.deepEqual(defaults, {
    enabled: false,
    color1: DEFAULT_GRADIENT_COLOR_1,
    color2: DEFAULT_GRADIENT_COLOR_2,
    finish: DEFAULT_GRADIENT_FINISH,
  });

  assert.deepEqual(
    GRADIENT_FINISH_MODES.map((m) => m.key),
    ['chrome', 'metallic', 'chameleon', 'matte']
  );

  const normalized = normalizeGradientState({
    enabled: 1,
    color1: '#ff3366',
    color2: 'lime',
    finish: 'chrome',
  });
  assert.deepEqual(normalized, {
    enabled: true,
    color1: '#FF3366',
    color2: 'aquamarine',
    finish: 'chrome',
  });

  const twoCustom = normalizeGradientState({
    enabled: true,
    color1: '#123456',
    color2: '#abcdef',
    finish: 'chameleon',
  });
  assert.deepEqual(twoCustom, {
    enabled: true,
    color1: '#123456',
    color2: '#ABCDEF',
    finish: 'chameleon',
  });

  const chromeCss = buildGradientCss('#E11D48', '#2DD4BF', 'chrome');
  const metallicCss = buildGradientCss('#E11D48', '#2DD4BF', 'metallic');
  const chameleonCss = buildGradientCss('#E11D48', '#2DD4BF', 'chameleon');
  const matteCss = buildGradientCss('#E11D48', '#2DD4BF', 'matte');
  assert.ok(chromeCss.startsWith('linear-gradient('));
  assert.ok(metallicCss.startsWith('linear-gradient('));
  assert.ok(chameleonCss.startsWith('linear-gradient('));
  assert.ok(matteCss.startsWith('linear-gradient('));
  assert.notEqual(chromeCss, matteCss);
  assert.notEqual(metallicCss, chameleonCss);

  assert.equal(getGradientContrast('#E11D48', '#8B5CF6', 'matte'), 'light');
  assert.equal(getGradientContrast('#EAB308', '#F4F4F5', 'matte'), 'dark');
});
