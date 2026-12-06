import { removeStorageKey, readTextStorage, writeTextStorage } from '../storage.js';

export const AVATAR_STORAGE_KEY = 'anime_profile_avatar';
export const AVATAR_QUERY_PARAM = 'avatar';
const MAX_EXTERNAL_URL_LENGTH = 2048;
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(gif|png|jpeg|jpg|webp|avif);base64,[a-z0-9+/=\s]+$/i;

export function isExternalHttpUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > MAX_EXTERNAL_URL_LENGTH) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeRasterDataUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return false;
  return SAFE_DATA_IMAGE_RE.test(trimmed);
}

export function sanitizeAvatarUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (isExternalHttpUrl(trimmed)) {
    return new URL(trimmed).href;
  }
  if (isSafeRasterDataUrl(trimmed)) {
    return trimmed;
  }
  return '';
}

export function readAvatarUrlFromLocation(searchString) {
  try {
    const rawSearch =
      typeof searchString === 'string'
        ? searchString
        : typeof window !== 'undefined'
          ? window.location.search
          : '';
    const params = new URLSearchParams(rawSearch);
    const candidate = params.get(AVATAR_QUERY_PARAM);
    if (!candidate) return '';
    return isExternalHttpUrl(candidate) ? new URL(candidate.trim()).href : '';
  } catch {
    return '';
  }
}

export function buildUrlWithAvatarParam(currentHref, avatarUrl) {
  const url = new URL(currentHref);
  const safeExternal = isExternalHttpUrl(avatarUrl) ? new URL(avatarUrl.trim()).href : '';
  if (safeExternal) {
    url.searchParams.set(AVATAR_QUERY_PARAM, safeExternal);
  } else {
    url.searchParams.delete(AVATAR_QUERY_PARAM);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function syncAvatarUrlToLocation(avatarUrl) {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return '';
  }
  try {
    const nextRelative = buildUrlWithAvatarParam(window.location.href, avatarUrl);
    window.history.replaceState(null, '', nextRelative);
    return nextRelative;
  } catch {
    return '';
  }
}

export function loadSavedAvatar() {
  const saved = readTextStorage(AVATAR_STORAGE_KEY, '');
  return sanitizeAvatarUrl(saved);
}

export function saveAvatarToStorage(avatarUrl) {
  const safe = sanitizeAvatarUrl(avatarUrl);
  if (!safe) {
    removeStorageKey(AVATAR_STORAGE_KEY);
    return '';
  }
  writeTextStorage(AVATAR_STORAGE_KEY, safe);
  return safe;
}

export function clearSavedAvatar() {
  removeStorageKey(AVATAR_STORAGE_KEY);
  syncAvatarUrlToLocation('');
  return '';
}
