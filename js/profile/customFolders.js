import { FOLDERS_META } from '../slotsData.js';
import {
  getAccountStorageKey,
  getCurrentStorageAccountId,
  readJsonStorage,
  removeStorageKey,
  writeJsonStorage,
} from '../storage.js';

export const CUSTOM_FOLDERS_STORAGE_KEY = 'anime_custom_folders';
export const MAX_CUSTOM_FOLDER_NAME = 28;
export const DEFAULT_CUSTOM_FOLDER_COLOR = '#8B5CF6';

export const CUSTOM_FOLDER_COLOR_PRESETS = [
  '#8B5CF6',
  '#06B6D4',
  '#F97316',
  '#14B8A6',
  '#A855F7',
  '#EC4899',
  '#84CC16',
  '#6366F1',
];

export function normalizeFolderColor(rawColor, fallback = DEFAULT_CUSTOM_FOLDER_COLOR) {
  const str = String(rawColor || '').trim();
  const match = str.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return fallback;
  return `#${match[1].toUpperCase()}`;
}

export function normalizeCustomFolders(raw) {
  if (!Array.isArray(raw)) return [];
  const defaultKeys = new Set(FOLDERS_META.map((f) => f.key));
  const defaultLabels = new Set(FOLDERS_META.map((f) => f.label.toLowerCase()));
  const seenKeys = new Set();
  const seenLabels = new Set();
  const out = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.key || '').trim();
    const label = String(item.label || '').trim().slice(0, MAX_CUSTOM_FOLDER_NAME);
    if (!key || !label) continue;
    const lowerLabel = label.toLowerCase();
    if (
      defaultKeys.has(key) ||
      defaultLabels.has(lowerLabel) ||
      seenKeys.has(key) ||
      seenLabels.has(lowerLabel)
    ) {
      continue;
    }
    seenKeys.add(key);
    seenLabels.add(lowerLabel);
    const color = normalizeFolderColor(item.color, DEFAULT_CUSTOM_FOLDER_COLOR);
    out.push({ key, label, color, isCustom: true });
  }

  return out;
}

export function getAllFolders(customFolders = []) {
  const normalized = normalizeCustomFolders(customFolders);
  return [
    ...FOLDERS_META.map((f) => ({
      key: f.key,
      label: f.label,
      color: f.color,
      isCustom: false,
    })),
    ...normalized,
  ];
}

export function addCustomFolder(
  customFolders,
  rawName,
  nowMs = Date.now(),
  rawColor = DEFAULT_CUSTOM_FOLDER_COLOR
) {
  const existing = normalizeCustomFolders(customFolders);
  const cleanName = String(rawName || '').trim().slice(0, MAX_CUSTOM_FOLDER_NAME);
  if (!cleanName) {
    return { folders: existing, created: null, error: 'Введите название закладки.' };
  }

  const allLabels = new Set(
    getAllFolders(existing).map((f) => f.label.toLowerCase())
  );
  if (allLabels.has(cleanName.toLowerCase())) {
    return {
      folders: existing,
      created: null,
      error: 'Закладка с таким названием уже существует.',
    };
  }

  const key = `custom_${nowMs}_${existing.length + 1}`;
  const color = normalizeFolderColor(rawColor, DEFAULT_CUSTOM_FOLDER_COLOR);
  const created = { key, label: cleanName, color, isCustom: true };
  return {
    folders: [...existing, created],
    created,
    error: '',
  };
}

export function updateCustomFolderColor(customFolders, folderKey, rawColor) {
  const existing = normalizeCustomFolders(customFolders);
  const nextColor = normalizeFolderColor(rawColor, DEFAULT_CUSTOM_FOLDER_COLOR);
  return existing.map((folder) =>
    folder.key === folderKey ? { ...folder, color: nextColor } : folder
  );
}

export function removeCustomFolder(customFolders, folderKey) {
  const existing = normalizeCustomFolders(customFolders);
  return existing.filter((f) => f.key !== folderKey);
}

export function loadCustomFolders(accountId = getCurrentStorageAccountId()) {
  const parsed = readJsonStorage(
    getAccountStorageKey(CUSTOM_FOLDERS_STORAGE_KEY, accountId),
    null
  );
  return parsed ? normalizeCustomFolders(parsed) : [];
}

export function saveCustomFolders(
  folders,
  accountId = getCurrentStorageAccountId()
) {
  const normalized = normalizeCustomFolders(folders);
  writeJsonStorage(
    getAccountStorageKey(CUSTOM_FOLDERS_STORAGE_KEY, accountId),
    normalized
  );
  return normalized;
}

export function clearCustomFolders(accountId = getCurrentStorageAccountId()) {
  removeStorageKey(getAccountStorageKey(CUSTOM_FOLDERS_STORAGE_KEY, accountId));
  return [];
}
