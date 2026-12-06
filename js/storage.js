import { restoreAccent } from './theme/accents.js';
import { restoreGradientMode } from './theme/gradientMode.js';
import { restoreShapeMode } from './theme/shapeMode.js';
import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  setCurrentStorageAccountId,
} from './utils/accountScope.js';

export {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  setCurrentStorageAccountId,
};

export const STORAGE_KEYS = {
  customBg: 'anime_custom_bg',
  slotFolders: 'anime_slot_folders',
  slotRatings: 'anime_slot_ratings',
  slotComments: 'anime_slot_comments',
  profileNickname: 'anime_profile_nickname',
};

export function readTextStorage(key, fallback = '') {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

export function writeTextStorage(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, String(value));
    }
  } catch {

  }
}

export function readJsonStorage(key, fallback = null) {
  const raw = readTextStorage(key, '');
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJsonStorage(key, value) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {

  }
}

export function removeStorageKey(key) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {

  }
}

export function applyCustomBackground(
  url,
  accountId = getCurrentStorageAccountId()
) {
  const cleanUrl = String(url || '').trim();
  if (typeof document !== 'undefined') {
    if (cleanUrl) {
      const safeUrl = cleanUrl.replace(/"/g, '%22').replace(/\)/g, '%29');
      document.documentElement.style.setProperty('--custom-bg-image', `url("${safeUrl}")`);
      document.documentElement.classList.add('has-custom-bg');
    } else {
      document.documentElement.style.setProperty('--custom-bg-image', 'none');
      document.documentElement.classList.remove('has-custom-bg');
    }
  }
  const key = getAccountStorageKey(STORAGE_KEYS.customBg, accountId);
  if (cleanUrl) {
    writeTextStorage(key, cleanUrl);
  } else {
    removeStorageKey(key);
  }
  return cleanUrl;
}

export function loadCustomBackground(accountId = getCurrentStorageAccountId()) {
  return readTextStorage(
    getAccountStorageKey(STORAGE_KEYS.customBg, accountId),
    ''
  );
}

export function restorePreferences(accountId = getCurrentStorageAccountId()) {
  setCurrentStorageAccountId(accountId);
  restoreAccent();
  restoreShapeMode();
  restoreGradientMode();
  const savedBg = loadCustomBackground(accountId);
  applyCustomBackground(savedBg, accountId);
  return savedBg;
}

export function loadSlotFolders(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(STORAGE_KEYS.slotFolders, accountId),
    null
  );
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const clean = {};
  Object.entries(parsed).forEach(([slotId, folderKey]) => {
    const id = Number(slotId);
    const key = String(folderKey || '').trim();
    if (Number.isInteger(id) && id > 0 && key) {
      clean[id] = key;
    }
  });
  return clean;
}

export function loadAllAccountSlotFolders(accountIds = []) {
  const map = {};
  (Array.isArray(accountIds) ? accountIds : []).forEach((id) => {
    if (!id) return;
    map[id] = loadSlotFolders(id);
  });
  return map;
}

export function saveSlotFolders(
  slotFolders,
  accountId = getCurrentStorageAccountId()
) {
  const clean = {};
  Object.entries(slotFolders || {}).forEach(([slotId, folderKey]) => {
    const id = Number(slotId);
    const key = String(folderKey || '').trim();
    if (Number.isInteger(id) && id > 0 && key) {
      clean[id] = key;
    }
  });
  writeJsonStorage(
    getAccountStorageKey(STORAGE_KEYS.slotFolders, accountId),
    clean
  );
  return clean;
}

export function clearSlotFolders(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(STORAGE_KEYS.slotFolders, accountId));
  return {};
}

export function loadSlotRatings(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(STORAGE_KEYS.slotRatings, accountId),
    null
  );
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const clean = {};
  Object.entries(parsed).forEach(([slotId, rawVal]) => {
    const id = Number(slotId);
    const num = Number(rawVal);
    if (Number.isInteger(id) && id > 0 && Number.isFinite(num) && num > 0) {
      clean[id] = Math.min(5, Math.max(0.5, Math.round(num * 2) / 2));
    }
  });
  return clean;
}

export function saveSlotRatings(
  slotRatings,
  accountId = getCurrentStorageAccountId()
) {
  const clean = {};
  Object.entries(slotRatings || {}).forEach(([slotId, rawVal]) => {
    const id = Number(slotId);
    const num = Number(rawVal);
    if (Number.isInteger(id) && id > 0 && Number.isFinite(num) && num > 0) {
      clean[id] = Math.min(5, Math.max(0.5, Math.round(num * 2) / 2));
    }
  });
  writeJsonStorage(
    getAccountStorageKey(STORAGE_KEYS.slotRatings, accountId),
    clean
  );
  return clean;
}

export function clearSlotRatings(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(STORAGE_KEYS.slotRatings, accountId));
  return {};
}

export function normalizeSlotComments(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean = {};
  Object.entries(raw).forEach(([rawSlotId, list]) => {
    const slotId = Number(rawSlotId);
    if (!Number.isInteger(slotId) || slotId <= 0 || !Array.isArray(list)) return;
    const seen = new Set();
    const entries = [];
    list.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const text = String(item.text || '').trim();
      if (!text) return;
      const id = String(item.id || '').trim() || `c_${slotId}_${idx + 1}`;
      if (seen.has(id)) return;
      seen.add(id);
      entries.push({
        id,
        slotId,
        authorId: String(item.authorId || '').trim() || '__self__',
        author: String(item.author || '').trim() || 'Гость',
        avatarUrl: String(item.avatarUrl || '').trim(),
        date: String(item.date || ''),
        time: String(item.time || ''),
        createdAt: Number.isFinite(Number(item.createdAt))
          ? Number(item.createdAt)
          : 0,
        text,
      });
    });
    if (entries.length > 0) {
      clean[slotId] = entries;
    }
  });
  return clean;
}

export function loadSlotComments() {
  const parsed = readJsonStorage(STORAGE_KEYS.slotComments, null);
  return normalizeSlotComments(parsed);
}

export function saveSlotComments(slotComments) {
  const normalized = normalizeSlotComments(slotComments);
  writeJsonStorage(STORAGE_KEYS.slotComments, normalized);
  return normalized;
}

export const MAX_NICKNAME_LENGTH = 30;

export function loadSavedNickname() {
  return readTextStorage(STORAGE_KEYS.profileNickname, '')
    .trim()
    .slice(0, MAX_NICKNAME_LENGTH);
}

export function saveNicknameToStorage(nickname) {
  const clean = String(nickname || '').trim().slice(0, MAX_NICKNAME_LENGTH);
  if (clean) {
    writeTextStorage(STORAGE_KEYS.profileNickname, clean);
  } else {
    removeStorageKey(STORAGE_KEYS.profileNickname);
  }
  return clean;
}

export function clearSavedNickname() {
  removeStorageKey(STORAGE_KEYS.profileNickname);
  return '';
}

export function loadStatsCompareFriendIds(
  accountId = getCurrentStorageAccountId()
) {
  const parsed = readJsonStorage(
    getAccountStorageKey('anime_stats_compare_friends', accountId),
    null
  );
  if (!Array.isArray(parsed)) return [];
  const seen = new Set();
  const out = [];
  for (const rawId of parsed) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function saveStatsCompareFriendIds(
  friendIds = [],
  accountId = getCurrentStorageAccountId()
) {
  const seen = new Set();
  const clean = [];
  for (const rawId of Array.isArray(friendIds) ? friendIds : []) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
  }
  writeJsonStorage(
    getAccountStorageKey('anime_stats_compare_friends', accountId),
    clean
  );
  return clean;
}

