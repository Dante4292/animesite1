import { getAllFolders } from './customFolders.js';

export const DEFAULT_EPISODE_MINUTES = 24;
export const DEFAULT_MOVIE_MINUTES = 110;
export const MAX_FRIENDS_COMPARE = 12;

export function computeBookmarkDistribution(slotFolders = {}, customFolders = []) {
  const allFolders = getAllFolders(customFolders);
  const counts = {};
  for (const folder of allFolders) {
    counts[folder.key] = 0;
  }

  let total = 0;
  for (const folderKey of Object.values(slotFolders || {})) {
    if (folderKey && Object.prototype.hasOwnProperty.call(counts, folderKey)) {
      counts[folderKey] += 1;
      total += 1;
    }
  }

  let cumulativePercent = 0;
  const stops = [];
  const segments = allFolders.map((folder) => {
    const count = counts[folder.key] || 0;
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    const exactShare = total > 0 ? (count / total) * 100 : 0;
    const start = cumulativePercent;
    const end = cumulativePercent + exactShare;
    cumulativePercent = end;

    if (count > 0) {
      stops.push(`${folder.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
    }

    return {
      key: folder.key,
      label: folder.label,
      color: folder.color,
      isCustom: Boolean(folder.isCustom),
      count,
      percent,
    };
  });

  const gradient =
    total > 0 && stops.length > 0
      ? `conic-gradient(${stops.join(', ')})`
      : 'conic-gradient(var(--border-color) 0% 100%)';

  return {
    total,
    segments,
    gradient,
  };
}

export function computeGenreAndTagPopularity(slots = [], slotFolders = {}, limit = 10) {
  const bookmarkedIds = new Set(
    Object.entries(slotFolders || {})
      .filter(([, folderKey]) => Boolean(folderKey))
      .map(([slotId]) => Number(slotId))
  );

  const bookmarkedSlots = (Array.isArray(slots) ? slots : []).filter((slot) =>
    bookmarkedIds.has(Number(slot.id))
  );
  const totalBookmarked = bookmarkedSlots.length;

  const genreCounts = new Map();
  const tagCounts = new Map();

  for (const slot of bookmarkedSlots) {
    for (const genre of Array.isArray(slot.genres) ? slot.genres : []) {
      if (!genre) continue;
      genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
    }
    for (const tag of Array.isArray(slot.tags) ? slot.tags : []) {
      if (!tag) continue;
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  function formatRanked(map) {
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'))
      .slice(0, Math.max(1, limit));

    const maxCount = sorted[0]?.[1] || 0;
    return sorted.map(([name, count]) => ({
      name,
      count,
      percent: totalBookmarked > 0 ? Math.round((count / totalBookmarked) * 100) : 0,
      barPercent: maxCount > 0 ? Math.round((count / maxCount) * 100) : 0,
    }));
  }

  return {
    totalBookmarked,
    genres: formatRanked(genreCounts),
    tags: formatRanked(tagCounts),
  };
}

export function estimateSlotMinutes(slot) {
  if (!slot) return 0;
  const type = String(slot.type || '').trim();
  const rawEpisodes = String(slot.episodes || '').trim();
  const parsedNum = Number.parseInt(rawEpisodes, 10);

  if (type === 'Фильм') {
    const count = Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : 1;
    return count * DEFAULT_MOVIE_MINUTES;
  }

  const epCount = Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : 12;
  return epCount * DEFAULT_EPISODE_MINUTES;
}

export function computeUserWatchTime(slots = [], slotFolders = {}) {
  const list = Array.isArray(slots) ? slots : [];
  let totalMinutes = 0;
  let watchedTitlesCount = 0;
  let episodesCount = 0;

  for (const slot of list) {
    const folderKey = slotFolders?.[slot.id];
    if (!folderKey || folderKey === 'planned') continue;

    const fullMinutes = estimateSlotMinutes(slot);
    const parsedEp = Number.parseInt(String(slot.episodes || ''), 10);
    const fullEp = Number.isFinite(parsedEp) && parsedEp > 0 ? parsedEp : slot.type === 'Фильм' ? 1 : 12;

    const factor = folderKey === 'watching' ? 0.5 : folderKey === 'dropped' ? 0.35 : 1;
    totalMinutes += Math.round(fullMinutes * factor);
    episodesCount += Math.max(1, Math.round(fullEp * factor));
    watchedTitlesCount += 1;
  }

  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const totalDays = Math.round((totalHours / 24) * 10) / 10;

  return {
    totalMinutes,
    totalHours,
    totalDays,
    watchedTitlesCount,
    episodesCount,
  };
}

export function normalizeStatsFriends(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  const seen = new Set();

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim().slice(0, 24);
    const hours = Number(item.hours);
    if (!name || !Number.isFinite(hours) || hours < 0) continue;
    const id = String(item.id || '').trim() || `friend_${out.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const titlesCount = Number.isFinite(Number(item.titlesCount))
      ? Math.max(0, Math.round(Number(item.titlesCount)))
      : Math.max(1, Math.round(hours / 5));

    out.push({
      id,
      name,
      hours: Math.round(hours * 10) / 10,
      titlesCount,
      color: /^#[0-9A-Fa-f]{6}$/.test(String(item.color || ''))
        ? String(item.color).toUpperCase()
        : '#64748B',
    });
    if (out.length >= MAX_FRIENDS_COMPARE) break;
  }

  return out;
}

/**
 * @param {Array<any>} friends
 * @param {{ name?: string, hours?: number | string, titlesCount?: number | string }} payload
 * @param {number} [nowMs]
 */
export function addStatsFriend(friends, { name, hours, titlesCount }, nowMs = Date.now()) {
  const existing = normalizeStatsFriends(friends);
  const cleanName = String(name || '').trim().slice(0, 24);
  const parsedHours = Number(hours);

  if (!cleanName) {
    return { friends: existing, error: 'emptyName' };
  }
  if (!Number.isFinite(parsedHours) || parsedHours < 0 || parsedHours > 20000) {
    return { friends: existing, error: 'invalidHours' };
  }
  if (existing.length >= MAX_FRIENDS_COMPARE) {
    return { friends: existing, error: 'limitReached' };
  }

  const palette = ['#6366F1', '#06B6D4', '#F97316', '#EC4899', '#14B8A6', '#A855F7'];
  const next = {
    id: `friend_${nowMs}_${existing.length + 1}`,
    name: cleanName,
    hours: Math.round(parsedHours * 10) / 10,
    titlesCount:
      Number.isFinite(Number(titlesCount)) && Number(titlesCount) >= 0
        ? Math.round(Number(titlesCount))
        : Math.max(0, Math.round(parsedHours / 5)),
    color: palette[existing.length % palette.length],
  };

  return {
    friends: [...existing, next],
    created: next,
    error: '',
  };
}

export function removeStatsFriend(friends, friendId) {
  const existing = normalizeStatsFriends(friends);
  return existing.filter((f) => f.id !== friendId);
}

/**
 * @param {{ userNickname?: string, userHours?: number, userTitlesCount?: number, friends?: Array<any> }} params
 */
export function buildFriendsWatchComparison({
  userNickname = 'Гость',
  userHours = 0,
  userTitlesCount = 0,
  friends = [],
}) {
  const safeUserHours = Math.max(0, Math.round((Number(userHours) || 0) * 10) / 10);
  const normalizedFriends = normalizeStatsFriends(friends);

  const entries = [
    {
      id: '__self__',
      name: String(userNickname || '').trim() || 'Гость',
      hours: safeUserHours,
      days: Math.round((safeUserHours / 24) * 10) / 10,
      titlesCount: Math.max(0, Math.round(Number(userTitlesCount) || 0)),
      isSelf: true,
      color: 'var(--accent)',
    },
    ...normalizedFriends.map((f) => ({
      id: f.id,
      name: f.name,
      hours: f.hours,
      days: Math.round((f.hours / 24) * 10) / 10,
      titlesCount: f.titlesCount,
      isSelf: false,
      color: f.color,
    })),
  ];

  entries.sort((a, b) => b.hours - a.hours || (a.isSelf ? -1 : b.isSelf ? 1 : 0));

  const maxHours = Math.max(1, ...entries.map((e) => e.hours));
  const friendsAvgHours =
    normalizedFriends.length > 0
      ? Math.round(
          (normalizedFriends.reduce((sum, f) => sum + f.hours, 0) /
            normalizedFriends.length) *
            10
        ) / 10
      : 0;

  const ranked = entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    barPercent:
      entry.hours > 0 ? Math.max(4, Math.round((entry.hours / maxHours) * 100)) : 0,
  }));

  const selfEntry = ranked.find((e) => e.isSelf);

  return {
    entries: ranked,
    userRank: selfEntry?.rank || 1,
    totalParticipants: ranked.length,
    friendsAvgHours,
    diffVsAvgHours: Math.round((safeUserHours - friendsAvgHours) * 10) / 10,
  };
}

export function computeAccountWatchSummary(slots = [], slotFolders = {}) {
  const watchTime = computeUserWatchTime(slots, slotFolders);
  const pop = computeGenreAndTagPopularity(slots, slotFolders, 1);
  const totalBookmarked = Object.values(slotFolders || {}).filter(Boolean).length;
  return {
    hours: watchTime.totalHours,
    watchedTitlesCount: watchTime.watchedTitlesCount,
    titlesCount: totalBookmarked,
    favoriteGenre: pop.genres[0]?.name || '—',
  };
}

