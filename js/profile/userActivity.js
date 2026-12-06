import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readTextStorage,
  removeStorageKey,
  writeTextStorage,
} from '../storage.js';
import { normalizeUserStatus } from './userStatus.js';

export const USER_REGISTERED_AT_STORAGE_KEY = 'anime_registered_at';
export const USER_LAST_ACTIVE_STORAGE_KEY = 'anime_last_active_at';
export const USER_CUSTOM_ACTIVITY_STORAGE_KEY = 'anime_custom_activity';
export const USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY =
  'anime_custom_activity_color';
export const DEFAULT_CUSTOM_ACTIVITY_COLOR = '#7C3AED';
export const IDLE_STATUS_COLOR = '#EAB308';
export const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
export const MAX_CUSTOM_ACTIVITY_LENGTH = 60;

const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad2(num) {
  return String(num).padStart(2, '0');
}

export function normalizeTimestamp(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.floor(num);
}

export function loadRegisteredAt(accountId = getCurrentStorageAccountId()) {
  return normalizeTimestamp(
    readTextStorage(
      getAccountStorageKey(USER_REGISTERED_AT_STORAGE_KEY, accountId),
      ''
    )
  );
}

export function ensureRegisteredAt(
  now = Date.now(),
  accountId = getCurrentStorageAccountId()
) {
  const existing = loadRegisteredAt(accountId);
  if (existing !== null) return existing;
  const fresh = normalizeTimestamp(now) ?? Date.now();
  writeTextStorage(
    getAccountStorageKey(USER_REGISTERED_AT_STORAGE_KEY, accountId),
    String(fresh)
  );
  return fresh;
}

export function resetRegisteredAt(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(
    getAccountStorageKey(USER_REGISTERED_AT_STORAGE_KEY, accountId)
  );
  return null;
}

export function loadLastActiveAt(accountId = getCurrentStorageAccountId()) {
  return normalizeTimestamp(
    readTextStorage(
      getAccountStorageKey(USER_LAST_ACTIVE_STORAGE_KEY, accountId),
      ''
    )
  );
}

export function touchLastActiveAt(
  now = Date.now(),
  accountId = getCurrentStorageAccountId()
) {
  const fresh = normalizeTimestamp(now) ?? Date.now();
  writeTextStorage(
    getAccountStorageKey(USER_LAST_ACTIVE_STORAGE_KEY, accountId),
    String(fresh)
  );
  return fresh;
}

export function resetLastActiveAt(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(
    getAccountStorageKey(USER_LAST_ACTIVE_STORAGE_KEY, accountId)
  );
  return null;
}

export function normalizeCustomActivity(raw) {
  const clean = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';
  return clean.slice(0, MAX_CUSTOM_ACTIVITY_LENGTH);
}

export function loadCustomActivity(accountId = getCurrentStorageAccountId()) {
  return normalizeCustomActivity(
    readTextStorage(
      getAccountStorageKey(USER_CUSTOM_ACTIVITY_STORAGE_KEY, accountId),
      ''
    )
  );
}

export function saveCustomActivity(
  raw,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeCustomActivity(raw);
  const key = getAccountStorageKey(USER_CUSTOM_ACTIVITY_STORAGE_KEY, accountId);
  if (!normalized) {
    removeStorageKey(key);
    return '';
  }
  writeTextStorage(key, normalized);
  return normalized;
}

export function clearCustomActivity(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(
    getAccountStorageKey(USER_CUSTOM_ACTIVITY_STORAGE_KEY, accountId)
  );
  return '';
}

export function normalizeCustomActivityColor(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  const match = text.match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
  if (!match) return '';
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  return `#${hex.toUpperCase()}`;
}

export function loadCustomActivityColor(
  accountId = getCurrentStorageAccountId()
) {
  return normalizeCustomActivityColor(
    readTextStorage(
      getAccountStorageKey(USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY, accountId),
      ''
    )
  );
}

export function saveCustomActivityColor(
  raw,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeCustomActivityColor(raw);
  const key = getAccountStorageKey(
    USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY,
    accountId
  );
  if (!normalized) {
    removeStorageKey(key);
    return '';
  }
  writeTextStorage(key, normalized);
  return normalized;
}

export function clearCustomActivityColor(
  accountId = getCurrentStorageAccountId()
) {
  removeStorageKey(
    getAccountStorageKey(USER_CUSTOM_ACTIVITY_COLOR_STORAGE_KEY, accountId)
  );
  return '';
}

const RU_SHORT_MONTHS = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export function formatProfileTimestamp(ms, lang = 'ru') {
  const ts = normalizeTimestamp(ms);
  if (ts === null) return '';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '';

  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const day = pad2(date.getDate());
  const monthIdx = date.getMonth();
  const year = date.getFullYear();

  if (String(lang || '').toLowerCase() === 'en') {
    const monthName = EN_MONTHS[monthIdx] || 'Jan';
    return `${monthName} ${date.getDate()}, ${year}, ${hours}:${minutes}`;
  }

  return `${day}.${pad2(monthIdx + 1)}.${year}, ${hours}:${minutes}`;
}

export function formatCompactRegistrationDate(ms, lang = 'ru') {
  const ts = normalizeTimestamp(ms);
  if (ts === null) return '';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '';

  const day = date.getDate();
  const monthIdx = date.getMonth();
  const year = date.getFullYear();

  if (String(lang || '').toLowerCase() === 'en') {
    const monthName = EN_MONTHS[monthIdx] || 'Jan';
    return `${monthName} ${day}, ${year}`;
  }

  const ruMonth = RU_SHORT_MONTHS[monthIdx] || 'янв';
  return `${day} ${ruMonth} ${year}`;
}

export function formatCompactLastActive(ms, lang = 'ru', nowMs = Date.now()) {
  const ts = normalizeTimestamp(ms);
  if (ts === null) return '';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '';

  const isEn = String(lang || '').toLowerCase() === 'en';
  const nowDate = new Date(Number.isFinite(nowMs) ? nowMs : Date.now());
  const diffMs = Math.max(0, nowDate.getTime() - ts);

  if (diffMs < 60 * 1000) {
    return isEn ? 'just now' : 'сейчас';
  }
  if (diffMs < 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    return isEn ? `${mins}m ago` : `${mins} мин назад`;
  }

  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const timeStr = `${hours}:${minutes}`;

  const startOfToday = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
  const dayDiff = Math.round((startOfToday - startOfTarget) / (24 * 60 * 60 * 1000));

  if (dayDiff === 0) {
    return isEn ? `today, ${timeStr}` : `сегодня, ${timeStr}`;
  }
  if (dayDiff === 1) {
    return isEn ? `yesterday, ${timeStr}` : `вчера, ${timeStr}`;
  }

  const day = date.getDate();
  const monthIdx = date.getMonth();
  const sameYear = date.getFullYear() === nowDate.getFullYear();

  if (isEn) {
    const m = EN_MONTHS[monthIdx] || 'Jan';
    return sameYear ? `${m} ${day}, ${timeStr}` : `${m} ${day}, ${date.getFullYear()}`;
  }

  const ruM = RU_SHORT_MONTHS[monthIdx] || 'янв';
  return sameYear ? `${day} ${ruM}, ${timeStr}` : `${day} ${ruM} ${date.getFullYear()}`;
}

export function shouldShowRegistrationDate({ privacyState } = {}) {
  if (!privacyState || typeof privacyState.showRegistrationDate !== 'boolean') {
    return true;
  }
  return privacyState.showRegistrationDate;
}

export function shouldShowLastActive({ userStatus, privacyState } = {}) {
  const normalized = normalizeUserStatus(userStatus);
  if (normalized === 'invisible') {
    return false;
  }
  if (!privacyState || typeof privacyState.showLastActive !== 'boolean') {
    return true;
  }
  return privacyState.showLastActive;
}

export function isUserIdle({
  lastInteractionAt = Number.NaN,
  now = Date.now(),
  userStatus = 'online',
  timeoutMs = IDLE_TIMEOUT_MS,
} = {}) {
  if (normalizeUserStatus(userStatus) === 'invisible') {
    return false;
  }
  if (!Number.isFinite(lastInteractionAt) || !Number.isFinite(now)) {
    return false;
  }
  return now - lastInteractionAt >= timeoutMs;
}

export function resolveEffectivePresence({
  userStatus = 'online',
  customActivity = '',
  customActivityColor = '',
  isIdle = false,
} = {}) {
  const baseStatus = normalizeUserStatus(userStatus);
  if (baseStatus === 'invisible') {
    return {
      status: 'invisible',
      dotStatus: 'invisible',
      isIdle: false,
      isCustom: false,
      color: '',
    };
  }

  const hasCustom = baseStatus === 'custom' && Boolean(customActivity);
  if (isIdle) {
    return {
      status: 'idle',
      dotStatus: 'idle',
      isIdle: true,
      isCustom: hasCustom,
      color: IDLE_STATUS_COLOR,
    };
  }

  if (hasCustom) {
    return {
      status: 'custom',
      dotStatus: 'custom',
      isIdle: false,
      isCustom: true,
      color: customActivityColor || '',
    };
  }

  return {
    status: 'online',
    dotStatus: 'online',
    isIdle: false,
    isCustom: false,
    color: '',
  };
}
