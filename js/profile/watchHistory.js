import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readJsonStorage,
  removeStorageKey,
  writeJsonStorage,
} from '../storage.js';

export const WATCH_HISTORY_STORAGE_KEY = 'anime_watch_history';
const MAX_HISTORY_ENTRIES = 50;

function formatWatchedAt(dateObj) {
  const datePart = dateObj.toLocaleDateString('ru-RU');
  const timePart = dateObj.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function recordWatchHistoryEntry(historyList, slot, now = new Date()) {
  if (!slot || !slot.id) return Array.isArray(historyList) ? [...historyList] : [];
  const slotId = Number(slot.id);
  const filtered = (Array.isArray(historyList) ? historyList : []).filter(
    (entry) => Number(entry.slotId) !== slotId
  );

  const nextEntry = {
    slotId,
    title: slot.title || `Тайтл #${slotId}`,
    poster: slot.poster || `assets/posters/${slotId}.webp`,
    type: slot.type || '',
    year: slot.year || null,
    watchedAtLabel: formatWatchedAt(now),
    timestamp: now.getTime(),
  };

  return [nextEntry, ...filtered].slice(0, MAX_HISTORY_ENTRIES);
}

export function removeWatchHistoryEntry(historyList, slotId) {
  const targetId = Number(slotId);
  return (Array.isArray(historyList) ? historyList : []).filter(
    (entry) => Number(entry.slotId) !== targetId
  );
}

export function loadWatchHistory(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(WATCH_HISTORY_STORAGE_KEY, accountId),
    null
  );
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((entry) => entry && Number(entry.slotId) > 0)
    .slice(0, MAX_HISTORY_ENTRIES);
}

export function saveWatchHistory(
  historyList,
  accountId = getCurrentStorageAccountId()
) {
  const clean = (Array.isArray(historyList) ? historyList : []).slice(
    0,
    MAX_HISTORY_ENTRIES
  );
  writeJsonStorage(
    getAccountStorageKey(WATCH_HISTORY_STORAGE_KEY, accountId),
    clean
  );
  return clean;
}

export function clearWatchHistoryEntries(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(WATCH_HISTORY_STORAGE_KEY, accountId));
  return [];
}
