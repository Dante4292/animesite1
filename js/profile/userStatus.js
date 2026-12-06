import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readTextStorage,
  removeStorageKey,
  writeTextStorage,
} from '../storage.js';

export const USER_STATUS_STORAGE_KEY = 'anime_user_status';
export const DEFAULT_USER_STATUS = 'online';
export const CUSTOM_USER_STATUS = 'custom';

export const USER_STATUS_OPTIONS = [
  {
    key: 'online',
    label: 'В сети',
    description: 'Ваш статус виден другим пользователям',
  },
  {
    key: 'invisible',
    label: 'Невидимка',
    description: 'Для других пользователей вы отображаетесь не в сети',
  },
];

const CUSTOM_STATUS_META = {
  key: CUSTOM_USER_STATUS,
  label: 'Своя активность',
  description: 'Ваша кастомная активность отображается вместо статуса «В сети»',
};

const VALID_STATUS_KEYS = new Set([
  ...USER_STATUS_OPTIONS.map((item) => item.key),
  CUSTOM_USER_STATUS,
]);

export function normalizeUserStatus(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return VALID_STATUS_KEYS.has(key) ? key : DEFAULT_USER_STATUS;
}

export function getUserStatusMeta(statusKey) {
  const normalized = normalizeUserStatus(statusKey);
  if (normalized === CUSTOM_USER_STATUS) {
    return CUSTOM_STATUS_META;
  }
  return (
    USER_STATUS_OPTIONS.find((item) => item.key === normalized) ||
    USER_STATUS_OPTIONS[0]
  );
}

export function loadUserStatus(accountId = getCurrentStorageAccountId()) {
  return normalizeUserStatus(
    readTextStorage(getAccountStorageKey(USER_STATUS_STORAGE_KEY, accountId), '')
  );
}

export function saveUserStatus(
  statusKey,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeUserStatus(statusKey);
  writeTextStorage(
    getAccountStorageKey(USER_STATUS_STORAGE_KEY, accountId),
    normalized
  );
  return normalized;
}

export function clearUserStatus(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(USER_STATUS_STORAGE_KEY, accountId));
  return DEFAULT_USER_STATUS;
}
