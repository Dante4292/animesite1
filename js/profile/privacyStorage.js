import { readJsonStorage, writeJsonStorage } from '../storage.js';

export const PRIVACY_STORAGE_KEY = 'anime_privacy_settings';

export const PRIVACY_GROUPS = [
  {
    id: 'profile',
    title: 'Видимость профиля и закладок',
    description:
      'Управляйте тем, кто видит вашу страницу, закладки и форму комментариев.',
    options: [
      {
        key: 'showProfile',
        label: 'Показывать профиль другим пользователям',
        defaultValue: true,
      },
      {
        key: 'allowProfileComments',
        label: 'Разрешить комментарии в профиле',
        defaultValue: true,
      },
      {
        key: 'hideProfileComments',
        label: 'Скрыть комментарии от других',
        defaultValue: false,
      },
      {
        key: 'hideAllBookmarks',
        label: 'Скрыть закладки от других',
        defaultValue: false,
      },
    ],
  },
  {
    id: 'activity',
    title: 'Активность и история',
    description: 'Параметры отображения вашей активности на портале.',
    options: [
      {
        key: 'hideWatchHistory',
        label: 'Скрыть историю просмотра от других пользователей',
        defaultValue: false,
      },
      {
        key: 'showOnlineStatus',
        label: 'Показывать статус активности в профиле',
        defaultValue: true,
      },
      {
        key: 'showRegistrationDate',
        label: 'Показывать дату и время регистрации',
        defaultValue: true,
      },
      {
        key: 'showLastActive',
        label: 'Показывать время последней активности (в режиме «В сети»)',
        defaultValue: true,
      },
    ],
  },
  {
    id: 'subscriptions',
    title: 'Рассылка и уведомления',
    description: 'Выберите рассылки изменений сайта и новостей по вашему желанию.',
    options: [
      {
        key: 'notifyUpdates',
        label: 'Получать рассылку новых изменений и обновлений сайта',
        defaultValue: false,
      },
      {
        key: 'notifyNews',
        label: 'Получать рассылку новостей и анонсов',
        defaultValue: false,
      },
    ],
  },
];

export const PRIVACY_OPTIONS = PRIVACY_GROUPS.flatMap((group) => group.options);

function normalizeHiddenFoldersList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  list.forEach((item) => {
    const key = String(item || '').trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(key);
  });
  return result;
}

export function createDefaultPrivacyState() {
  const result = {};
  PRIVACY_OPTIONS.forEach((opt) => {
    result[opt.key] = opt.defaultValue;
  });
  result.hiddenFolders = [];
  return result;
}

export function normalizePrivacyState(raw) {
  const base = createDefaultPrivacyState();
  if (!raw || typeof raw !== 'object') return base;
  PRIVACY_OPTIONS.forEach((opt) => {
    if (typeof raw[opt.key] === 'boolean') {
      base[opt.key] = raw[opt.key];
    }
  });
  base.hiddenFolders = normalizeHiddenFoldersList(raw.hiddenFolders);
  return base;
}

export function isFolderHidden(privacyState, folderKey) {
  const key = String(folderKey || '').trim();
  if (!key) return false;
  const list = Array.isArray(privacyState?.hiddenFolders)
    ? privacyState.hiddenFolders
    : [];
  return list.includes(key);
}

export function toggleHiddenFolder(privacyState, folderKey) {
  const base = normalizePrivacyState(privacyState);
  const key = String(folderKey || '').trim();
  if (!key) return base;
  const exists = base.hiddenFolders.includes(key);
  return {
    ...base,
    hiddenFolders: exists
      ? base.hiddenFolders.filter((item) => item !== key)
      : [...base.hiddenFolders, key],
  };
}

export function removeHiddenFolderKey(privacyState, folderKey) {
  const base = normalizePrivacyState(privacyState);
  const key = String(folderKey || '').trim();
  if (!key) return base;
  return {
    ...base,
    hiddenFolders: base.hiddenFolders.filter((item) => item !== key),
  };
}

export function getPrivacyStorageKey(accountId = '__self__') {
  const cleanId = String(accountId || '__self__').trim();
  if (!cleanId || cleanId === '__self__') {
    return PRIVACY_STORAGE_KEY;
  }
  return `${PRIVACY_STORAGE_KEY}_${cleanId}`;
}

export function loadPrivacyState(accountId = '__self__') {
  const parsed = readJsonStorage(getPrivacyStorageKey(accountId), null);
  return parsed ? normalizePrivacyState(parsed) : createDefaultPrivacyState();
}

export function savePrivacyState(nextState, accountId = '__self__') {
  const normalized = normalizePrivacyState(nextState);
  writeJsonStorage(getPrivacyStorageKey(accountId), normalized);
  return normalized;
}

export function resolveProfileVisibilityForVisitor(
  privacyState,
  { isOwner = false } = {}
) {
  if (isOwner) {
    return {
      canViewProfile: true,
      canViewBookmarks: true,
      canViewComments: true,
      canLeaveComments: true,
      hiddenFolderKeys: [],
    };
  }
  const normalized = normalizePrivacyState(privacyState);
  const canViewProfile = Boolean(normalized.showProfile);
  return {
    canViewProfile,
    canViewBookmarks: canViewProfile && !normalized.hideAllBookmarks,
    canViewComments: canViewProfile && !normalized.hideProfileComments,
    canLeaveComments: canViewProfile && Boolean(normalized.allowProfileComments),
    hiddenFolderKeys: canViewProfile ? normalized.hiddenFolders : [],
  };
}

export function filterVisibleFoldersForVisitor(
  folders,
  privacyState,
  { isOwner = false } = {}
) {
  const list = Array.isArray(folders) ? folders : [];
  if (isOwner) return list;
  const visibility = resolveProfileVisibilityForVisitor(privacyState, {
    isOwner: false,
  });
  if (!visibility.canViewBookmarks) return [];
  const hiddenSet = new Set(visibility.hiddenFolderKeys);
  return list.filter((folder) => folder && !hiddenSet.has(folder.key));
}

export function filterVisibleSlotFoldersForVisitor(
  slotFolders,
  privacyState,
  { isOwner = false } = {}
) {
  const source =
    slotFolders && typeof slotFolders === 'object' ? slotFolders : {};
  if (isOwner) return { ...source };
  const visibility = resolveProfileVisibilityForVisitor(privacyState, {
    isOwner: false,
  });
  if (!visibility.canViewBookmarks) return {};
  const hiddenSet = new Set(visibility.hiddenFolderKeys);
  const filtered = {};
  Object.entries(source).forEach(([slotId, folderKey]) => {
    if (folderKey && !hiddenSet.has(folderKey)) {
      filtered[slotId] = folderKey;
    }
  });
  return filtered;
}
