import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readJsonStorage,
  removeStorageKey,
  writeJsonStorage,
} from '../storage.js';

export const NICKNAME_HISTORY_STORAGE_KEY = 'anime_nickname_history';
export const MAX_NICKNAME_HISTORY = 20;

export function normalizeNicknameHistory(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  const seenIds = new Set();

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const from = String(item.from || '').trim();
    const to = String(item.to || '').trim();
    if (!from || !to || from === to) continue;

    const id = String(item.id || '').trim() || `nick_${out.length + 1}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    out.push({
      id,
      from,
      to,
      date: String(item.date || ''),
      time: String(item.time || ''),
      changedAt: Number.isFinite(Number(item.changedAt))
        ? Number(item.changedAt)
        : 0,
    });
    if (out.length >= MAX_NICKNAME_HISTORY) break;
  }

  return out;
}

export function recordNicknameChange(
  history,
  previousNickname,
  nextNickname,
  now = new Date()
) {
  const list = Array.isArray(history) ? history : [];
  const prev = String(previousNickname || '').trim() || 'Гость';
  const next = String(nextNickname || '').trim();
  if (!next || prev === next) {
    return list;
  }

  const ts = now instanceof Date ? now : new Date(now);
  const entry = {
    id: `nick_${ts.getTime()}_${list.length + 1}`,
    from: prev,
    to: next,
    date: ts.toLocaleDateString('ru-RU'),
    time: ts.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    changedAt: ts.getTime(),
  };

  return [entry, ...list].slice(0, MAX_NICKNAME_HISTORY);
}

export function loadNicknameHistory(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(NICKNAME_HISTORY_STORAGE_KEY, accountId),
    null
  );
  return parsed ? normalizeNicknameHistory(parsed) : [];
}

export function saveNicknameHistory(
  history,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeNicknameHistory(history);
  writeJsonStorage(
    getAccountStorageKey(NICKNAME_HISTORY_STORAGE_KEY, accountId),
    normalized
  );
  return normalized;
}

export function clearNicknameHistory(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(NICKNAME_HISTORY_STORAGE_KEY, accountId));
  return [];
}
