import { readJsonStorage, writeJsonStorage } from '../storage.js';

export const PRIMARY_ACCOUNT_ID = '__self__';

export const LOCAL_ACCOUNT_IDS = [PRIMARY_ACCOUNT_ID];

export const ACTIVE_ACCOUNT_STORAGE_KEY = 'anime_active_account';
export const ACCOUNTS_STORAGE_KEY = 'anime_accounts_profiles';

export const DEFAULT_ACCOUNTS = [
  {
    id: PRIMARY_ACCOUNT_ID,
    slot: 1,
    nickname: 'Гость',
    handle: '@profile_1',
    color: '#8B5CF6',
    avatarUrl: '',
    status: 'online',
    watchedHours: 0,
    titlesCount: 0,
    favoriteGenre: '—',
  },
];

const LOCAL_ACCOUNT_ID_SET = new Set(LOCAL_ACCOUNT_IDS);

export function isLocalAccountId(rawId) {
  return LOCAL_ACCOUNT_ID_SET.has(String(rawId || ''));
}

export function normalizeAccountId(rawId) {
  const id = String(rawId || '');
  return LOCAL_ACCOUNT_ID_SET.has(id) ? id : PRIMARY_ACCOUNT_ID;
}

export function createDefaultAccounts(primaryOverrides = {}) {
  return DEFAULT_ACCOUNTS.map((acc) => {
    if (acc.id === PRIMARY_ACCOUNT_ID) {
      return {
        ...acc,
        nickname:
          String(primaryOverrides.nickname || '').trim().slice(0, 30) ||
          acc.nickname,
        avatarUrl: String(primaryOverrides.avatarUrl || '').trim(),
      };
    }
    return { ...acc };
  });
}

export function normalizeAccounts(rawList, primaryOverrides = {}) {
  const defaults = createDefaultAccounts(primaryOverrides);
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return defaults;
  }
  const byId = new Map();
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const id = String(item.id || '').trim();
    if (!LOCAL_ACCOUNT_ID_SET.has(id)) continue;
    byId.set(id, item);
  }
  return defaults.map((base) => {
    const saved = byId.get(base.id);
    if (!saved) return base;
    return {
      ...base,
      nickname:
        String(saved.nickname || '').trim().slice(0, 30) || base.nickname,
      avatarUrl: String(saved.avatarUrl || '').trim(),
    };
  });
}

export function loadActiveAccountId() {
  const raw = readJsonStorage(ACTIVE_ACCOUNT_STORAGE_KEY, PRIMARY_ACCOUNT_ID);
  return normalizeAccountId(raw);
}

export function loadAccountsData(primaryOverrides = {}) {
  const parsed = readJsonStorage(ACCOUNTS_STORAGE_KEY, null);
  return normalizeAccounts(parsed, primaryOverrides);
}

export function saveAccountsData(accounts) {
  const normalized = normalizeAccounts(accounts);
  writeJsonStorage(ACCOUNTS_STORAGE_KEY, normalized);
  return normalized;
}

export function getAccountProfile(accounts, accountId) {
  const id = normalizeAccountId(accountId);
  const list = Array.isArray(accounts) ? accounts : createDefaultAccounts();
  return list.find((a) => a.id === id) || list[0];
}

export function updateAccountProfile(accounts, accountId, patch = {}) {
  const id = normalizeAccountId(accountId);
  const list = normalizeAccounts(accounts);
  return list.map((acc) => {
    if (acc.id !== id) return acc;
    const nextNick =
      typeof patch.nickname === 'string'
        ? patch.nickname.trim().slice(0, 30) || acc.nickname
        : acc.nickname;
    const nextAvatar =
      typeof patch.avatarUrl === 'string' ? patch.avatarUrl.trim() : acc.avatarUrl;
    return {
      ...acc,
      nickname: nextNick,
      avatarUrl: nextAvatar,
    };
  });
}
