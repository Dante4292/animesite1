import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOTS_DATA } from '../js/slotsData.js';
import {
  SELF_USER_ID,
  createDefaultPeopleState,
  deleteDirectChat,
  getAcceptedFriendsForStats,
} from '../js/people/peopleStore.js';
import { createDefaultAccounts } from '../js/people/accountsStore.js';
import {
  addStatsFriend,
  buildFriendsWatchComparison,
  computeAccountWatchSummary,
  computeBookmarkDistribution,
  computeGenreAndTagPopularity,
  computeUserWatchTime,
  estimateSlotMinutes,
  removeStatsFriend,
} from '../js/profile/statsEngine.js';

test('statsEngine computes bookmark distribution with custom colors, genre/tag popularity, and friends watch-time comparison', () => {
  const customFolders = [
    { key: 'custom_1', label: 'Шедевры', color: '#06B6D4', isCustom: true },
  ];
  const slotFolders = {
    40: 'completed',
    25: 'favorites',
    16: 'watching',
    27: 'custom_1',
    15: 'planned',
  };

  const dist = computeBookmarkDistribution(slotFolders, customFolders);
  assert.equal(dist.total, 5);
  assert.equal(dist.segments.length, 6);
  const customSeg = dist.segments.find((s) => s.key === 'custom_1');
  assert.equal(customSeg?.count, 1);
  assert.equal(customSeg?.color, '#06B6D4');
  assert.equal(customSeg?.percent, 20);
  assert.ok(dist.gradient.includes('#06B6D4'));
  assert.ok(dist.gradient.includes('#EAB308'));
  assert.ok(dist.gradient.includes('#EC4899'));

  const popularity = computeGenreAndTagPopularity(SLOTS_DATA, slotFolders, 5);
  assert.equal(popularity.totalBookmarked, 5);
  assert.ok(popularity.genres.length > 0);
  assert.ok(popularity.tags.length > 0);
  assert.ok(popularity.genres[0].count >= 1);
  assert.ok(popularity.tags[0].count >= 1);

  const spirited = SLOTS_DATA.find((s) => s.id === 27);
  const frieren = SLOTS_DATA.find((s) => s.id === 40);
  assert.equal(estimateSlotMinutes(spirited), 110);
  assert.equal(estimateSlotMinutes(frieren), 28 * 24);

  const watchTime = computeUserWatchTime(SLOTS_DATA, slotFolders);
  assert.ok(watchTime.totalMinutes > 0);
  assert.ok(watchTime.totalHours > 10);
  assert.equal(watchTime.watchedTitlesCount, 4);

  let friends = [{ id: 'f1', name: 'Акира', hours: 120, titlesCount: 22, color: '#38BDF8' }];
  const added = addStatsFriend(friends, { name: 'Юки', hours: 45, titlesCount: 9 }, 1000);
  assert.equal(added.error, '');
  friends = added.friends;
  assert.equal(friends.length, 2);

  const comparison = buildFriendsWatchComparison({
    userNickname: 'Тестер',
    userHours: watchTime.totalHours,
    userTitlesCount: watchTime.watchedTitlesCount,
    friends,
  });
  assert.equal(comparison.entries.length, 3);
  assert.ok(comparison.entries.some((e) => e.isSelf && e.name === 'Тестер'));
  assert.ok(comparison.entries[0].hours >= comparison.entries[1].hours);
  assert.ok(comparison.userRank >= 1 && comparison.userRank <= 3);

  const removed = removeStatsFriend(friends, 'f1');
  assert.equal(removed.length, 1);
});

test('primary profile starts empty with 0 titles, computes dynamic stats, and starts with 0 friends', () => {
  const accounts = createDefaultAccounts();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].titlesCount, 0);
  assert.equal(accounts[0].watchedHours, 0);
  assert.equal(accounts[0].favoriteGenre, '—');

  const emptySummary = computeAccountWatchSummary(SLOTS_DATA, {});
  assert.equal(emptySummary.titlesCount, 0);
  assert.equal(emptySummary.hours, 0);
  assert.equal(emptySummary.favoriteGenre, '—');

  const populatedSummary = computeAccountWatchSummary(SLOTS_DATA, { 40: 'completed' });
  assert.equal(populatedSummary.titlesCount, 1);
  assert.ok(populatedSummary.hours > 10);
  assert.notEqual(populatedSummary.favoriteGenre, '—');

  const people: any = createDefaultPeopleState();
  const friendsForStats = getAcceptedFriendsForStats(people, SELF_USER_ID, accounts);
  assert.deepEqual(friendsForStats, []);

  const badDel = deleteDirectChat(people, 'missing_dm', SELF_USER_ID);
  assert.equal(badDel.error, 'chatNotFound');
});

test('compact profile registration/last-active formatters and opt-in stats compare friends storage work cleanly', async () => {
  const {
    formatCompactRegistrationDate,
    formatCompactLastActive,
  } = await import('../js/profile/userActivity.js');
  const {
    loadStatsCompareFriendIds,
    saveStatsCompareFriendIds,
  } = await import('../js/storage.js');

  const sampleNow = new Date(2026, 10, 28, 14, 30, 0).getTime();
  assert.equal(formatCompactRegistrationDate(sampleNow, 'ru'), '28 ноя 2026');
  assert.equal(formatCompactRegistrationDate(sampleNow, 'en'), 'Nov 28, 2026');

  assert.equal(formatCompactLastActive(sampleNow - 15_000, 'ru', sampleNow), 'сейчас');
  assert.equal(formatCompactLastActive(sampleNow - 15_000, 'en', sampleNow), 'just now');
  assert.equal(formatCompactLastActive(sampleNow - 5 * 60_000, 'ru', sampleNow), '5 мин назад');
  assert.equal(formatCompactLastActive(sampleNow - 5 * 60_000, 'en', sampleNow), '5m ago');
  assert.equal(
    formatCompactLastActive(new Date(2026, 10, 28, 11, 5, 0).getTime(), 'ru', sampleNow),
    'сегодня, 11:05'
  );
  assert.equal(
    formatCompactLastActive(new Date(2026, 10, 27, 19, 20, 0).getTime(), 'ru', sampleNow),
    'вчера, 19:20'
  );

  const mem = new Map<string, string>();
  const origLS = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
      setItem: (k: string, v: string) => mem.set(k, String(v)),
      removeItem: (k: string) => mem.delete(k),
    },
  });
  try {
    assert.deepEqual(loadStatsCompareFriendIds('__self__'), []);
    saveStatsCompareFriendIds(['f1', 'f1', 'f2'], '__self__');
    assert.deepEqual(loadStatsCompareFriendIds('__self__'), ['f1', 'f2']);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: origLS,
    });
  }
});
